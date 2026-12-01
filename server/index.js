import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  loadDb,
  saveDb,
  getDbVersion,
  generateId,
  generateTrackingId,
  formatTimestamp,
  addDays,
  pushNotification,
  releaseDispatchResources,
  syncOrderFromShipments,
  VALID_SHIPMENT_TRANSITIONS,
  MODE_DEFAULT_DAYS,
} from './store.js';

const app = express();
const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || '0.0.0.0';
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    if (ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'logitrack-api', version: getDbVersion() });
});

// Auth middleware
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const db = loadDb();
  const userId = db.sessions?.[token];
  if (!userId) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    return res.status(401).json({ error: 'User account not found' });
  }
  const { password, ...safeUser } = user;
  req.user = safeUser;
  req.token = token;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions for this resource' });
    }
    next();
  };
}

// --- AUTH ROUTES ---
app.get('/api/auth/demo-accounts', (_req, res) => {
  const db = loadDb();
  const safe = db.users.map(({ password, ...u }) => u);
  res.json({ accounts: safe });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password, expectedRole } = req.body || {};
  const db = loadDb();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase() && u.password === password
  );
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (expectedRole && user.role !== expectedRole) {
    const roleLabel =
      expectedRole === 'admin'
        ? 'Logistics Admin'
        : expectedRole === 'seller'
        ? 'Seller'
        : 'Customer';
    return res.status(403).json({
      error: `This account is not authorized for the ${roleLabel} portal. Please return to role selection and choose the matching portal.`,
    });
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions = db.sessions || {};
  db.sessions[token] = user.id;
  saveDb(db);
  const { password: _p, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', authenticate, (req, res) => {
  const db = loadDb();
  if (db.sessions && db.sessions[req.token]) {
    delete db.sessions[req.token];
    saveDb(db);
  }
  res.json({ ok: true });
});

// --- BOOTSTRAP STATE (ROLE-SCOPED & VERSIONED) ---
app.get('/api/bootstrap', authenticate, (req, res) => {
  const currentVersion = getDbVersion();
  if (req.query.v && Number(req.query.v) === currentVersion) {
    return res.json({ unchanged: true, version: currentVersion });
  }

  const db = loadDb();
  const { role, id: userId } = req.user;

  const notifications = db.notifications.filter((n) =>
    role === 'admin' ? true : n.userId === userId
  );

  if (role === 'admin') {
    return res.json({
      version: currentVersion,
      user: req.user,
      users: db.users.map(({ password, ...u }) => u),
      warehouses: db.warehouses,
      products: db.products,
      orders: db.orders,
      shipments: db.shipments,
      vehicles: db.vehicles,
      drivers: db.drivers,
      dispatches: db.dispatches,
      notifications,
    });
  }

  if (role === 'seller') {
    const products = db.products.filter((p) => p.sellerId === userId);
    const orders = db.orders.filter((o) => o.sellerId === userId);
    const shipments = db.shipments.filter((s) => s.sellerId === userId);
    return res.json({
      version: currentVersion,
      user: req.user,
      warehouses: db.warehouses,
      products,
      orders,
      shipments,
      vehicles: db.vehicles.map((v) => ({
        id: v.id,
        regNumber: v.regNumber,
        type: v.type,
        transportMode: v.transportMode,
      })),
      drivers: db.drivers.map((d) => ({ id: d.id, name: d.name, contact: d.contact })),
      dispatches: [],
      notifications,
    });
  }

  // customer
  const orders = db.orders.filter((o) => o.customerId === userId);
  const shipments = db.shipments.filter((s) => s.customerId === userId);
  return res.json({
    version: currentVersion,
    user: req.user,
    warehouses: db.warehouses,
    products: db.products, // catalog is public to authenticated customers
    orders,
    shipments,
    vehicles: db.vehicles.map((v) => ({
      id: v.id,
      regNumber: v.regNumber,
      type: v.type,
      transportMode: v.transportMode,
    })),
    drivers: db.drivers.map((d) => ({ id: d.id, name: d.name, contact: d.contact })),
    dispatches: [],
    notifications,
  });
});

// --- NOTIFICATIONS ---
app.post('/api/notifications/:id/read', authenticate, (req, res) => {
  const db = loadDb();
  const note = db.notifications.find((n) => n.id === req.params.id);
  if (!note) return res.status(404).json({ error: 'Notification not found' });
  if (req.user.role !== 'admin' && note.userId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  note.read = true;
  saveDb(db);
  res.json({ notification: note });
});

app.post('/api/notifications/read-all', authenticate, (req, res) => {
  const db = loadDb();
  for (const n of db.notifications) {
    if (req.user.role === 'admin' || n.userId === req.user.id) {
      n.read = true;
    }
  }
  saveDb(db);
  res.json({ ok: true });
});

// --- PRODUCTS & INVENTORY ---
app.post('/api/products', authenticate, requireRole('seller', 'admin'), (req, res) => {
  const db = loadDb();
  const { name, sku, category, warehouseId, unitPrice, weightKg, stockOnHand, description } =
    req.body || {};

  if (!name?.trim() || !warehouseId) {
    return res.status(400).json({ error: 'Product name and warehouse are required' });
  }
  const wh = db.warehouses.find((w) => w.id === warehouseId);
  if (!wh) return res.status(400).json({ error: 'Invalid warehouse selected' });

  const sellerId = req.user.role === 'seller' ? req.user.id : req.body.sellerId || req.user.id;
  const seller = db.users.find((u) => u.id === sellerId);

  const product = {
    id: generateId(db.products, 'PRD', 501),
    sku: sku?.trim() || `SKU-${Date.now().toString().slice(-5)}`,
    name: name.trim(),
    category: category?.trim() || 'General Freight',
    sellerId,
    sellerName: seller ? seller.name : req.user.name,
    warehouseId,
    unitPrice: Math.max(1, Number(unitPrice) || 100),
    weightKg: Math.max(0.5, Number(weightKg) || 1),
    stockOnHand: Math.max(0, Number(stockOnHand) || 0),
    reservedQty: 0,
    description: description?.trim() || '',
  };

  db.products.unshift(product);
  saveDb(db);
  res.status(201).json({ product });
});

app.patch('/api/products/:id', authenticate, requireRole('seller', 'admin'), (req, res) => {
  const db = loadDb();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (req.user.role === 'seller' && product.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: you can only modify your own products' });
  }

  const { name, category, warehouseId, unitPrice, weightKg, stockOnHand, description } =
    req.body || {};
  if (stockOnHand !== undefined && Number(stockOnHand) < product.reservedQty) {
    return res.status(400).json({
      error: `Stock on hand cannot be less than currently reserved quantity (${product.reservedQty})`,
    });
  }

  if (name !== undefined) product.name = name.trim();
  if (category !== undefined) product.category = category.trim();
  if (warehouseId !== undefined) product.warehouseId = warehouseId;
  if (unitPrice !== undefined) product.unitPrice = Math.max(1, Number(unitPrice));
  if (weightKg !== undefined) product.weightKg = Math.max(0.5, Number(weightKg));
  if (stockOnHand !== undefined) product.stockOnHand = Math.max(0, Number(stockOnHand));
  if (description !== undefined) product.description = description.trim();

  saveDb(db);
  res.json({ product });
});

app.delete('/api/products/:id', authenticate, requireRole('seller', 'admin'), (req, res) => {
  const db = loadDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const product = db.products[idx];
  if (req.user.role === 'seller' && product.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (product.reservedQty > 0) {
    return res.status(400).json({ error: 'Cannot delete product with reserved order stock' });
  }
  db.products.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// --- WAREHOUSES ---
app.post('/api/warehouses', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const { name, city, capacityUnits, manager } = req.body || {};
  if (!name?.trim() || !city?.trim()) {
    return res.status(400).json({ error: 'Warehouse name and city are required' });
  }
  const warehouse = {
    id: `WH-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    name: name.trim(),
    city: city.trim(),
    capacityUnits: Number(capacityUnits) || 5000,
    manager: manager?.trim() || 'Operations Lead',
  };
  db.warehouses.push(warehouse);
  saveDb(db);
  res.status(201).json({ warehouse });
});

// --- ORDERS ---
app.post('/api/orders', authenticate, (req, res) => {
  const db = loadDb();
  const { productId, quantity, deliveryAddress, customerName, pickupLocation, productName } =
    req.body || {};

  const qty = Number(quantity);
  if (!qty || qty <= 0) {
    return res.status(400).json({ error: 'Quantity must be greater than 0' });
  }

  let order;
  if (productId) {
    const product = db.products.find((p) => p.id === productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const available = product.stockOnHand - product.reservedQty;
    if (qty > available) {
      return res.status(400).json({
        error: `Insufficient available stock. Only ${available} units available to order.`,
      });
    }
    const wh = db.warehouses.find((w) => w.id === product.warehouseId);
    const customerId = req.user.role === 'customer' ? req.user.id : req.body.customerId || null;
    const custUser = customerId ? db.users.find((u) => u.id === customerId) : null;

    order = {
      id: generateId(db.orders, 'ORD', 1001),
      productId: product.id,
      productName: product.name,
      quantity: qty,
      unitPrice: product.unitPrice,
      totalAmount: qty * product.unitPrice,
      weightKg: qty * product.weightKg,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      customerId,
      customerName: custUser?.name || customerName?.trim() || req.user.name,
      warehouseId: product.warehouseId,
      pickupLocation: wh ? wh.city : pickupLocation?.trim() || 'Chennai, TN',
      deliveryAddress: deliveryAddress?.trim() || custUser?.city || 'Bengaluru, KA',
      orderDate: new Date().toISOString().slice(0, 10),
      status: 'Pending',
      warehouseStatus: 'Unreserved',
      fulfilledQty: 0,
      deliveryConfirmedByCustomer: false,
    };

    pushNotification(db, {
      userId: product.sellerId,
      role: 'seller',
      type: 'order',
      title: `New Order ${order.id}`,
      message: `${order.customerName} ordered ${qty} × ${product.name}.`,
      orderId: order.id,
    });
  } else {
    // Admin direct order creation fallback
    if (req.user.role !== 'admin') {
      return res.status(400).json({ error: 'Please select a valid product' });
    }
    if (!customerName?.trim() || !productName?.trim() || !pickupLocation?.trim() || !deliveryAddress?.trim()) {
      return res.status(400).json({ error: 'All order fields are required' });
    }
    order = {
      id: generateId(db.orders, 'ORD', 1001),
      productId: null,
      productName: productName.trim(),
      quantity: qty,
      unitPrice: 0,
      totalAmount: 0,
      weightKg: qty * 5,
      sellerId: null,
      sellerName: 'Direct',
      customerId: null,
      customerName: customerName.trim(),
      warehouseId: db.warehouses[0]?.id || 'WH-CHN',
      pickupLocation: pickupLocation.trim(),
      deliveryAddress: deliveryAddress.trim(),
      orderDate: new Date().toISOString().slice(0, 10),
      status: req.body.status || 'Pending',
      warehouseStatus: 'Unreserved',
      fulfilledQty: 0,
      deliveryConfirmedByCustomer: false,
    };
  }

  db.orders.unshift(order);
  saveDb(db);
  res.status(201).json({ order });
});

app.patch('/api/orders/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const allowedFields = ['customerName', 'productName', 'quantity', 'pickupLocation', 'deliveryAddress', 'orderDate', 'status'];
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) {
      order[key] = key === 'quantity' ? Number(req.body[key]) : req.body[key];
    }
  }
  saveDb(db);
  res.json({ order });
});

app.delete('/api/orders/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });
  const order = db.orders[idx];
  if (order.warehouseStatus === 'Reserved' || order.warehouseStatus === 'Picked' || order.warehouseStatus === 'Packed') {
    const product = db.products.find((p) => p.id === order.productId);
    if (product) {
      product.reservedQty = Math.max(0, product.reservedQty - order.quantity);
    }
  }
  db.orders.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// Seller confirms or rejects order (reserves stock on confirm!)
app.post('/api/orders/:id/decision', authenticate, requireRole('seller', 'admin'), (req, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'seller' && order.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: not your order' });
  }
  if (order.status !== 'Pending') {
    return res.status(400).json({ error: `Cannot decide order in "${order.status}" status` });
  }

  const { action, reason } = req.body || {};
  if (action === 'confirm') {
    if (order.productId) {
      const product = db.products.find((p) => p.id === order.productId);
      if (!product) return res.status(400).json({ error: 'Associated product not found' });
      const available = product.stockOnHand - product.reservedQty;
      if (available < order.quantity) {
        return res.status(400).json({
          error: `Insufficient stock to reserve (${available} available, ${order.quantity} needed)`,
        });
      }
      product.reservedQty += order.quantity;
      order.warehouseStatus = 'Reserved';
    }
    order.status = 'Confirmed';

    pushNotification(db, {
      userId: order.customerId,
      role: 'customer',
      type: 'order',
      title: `Order ${order.id} Confirmed`,
      message: `${order.sellerName} confirmed your order and reserved stock at ${order.pickupLocation}.`,
      orderId: order.id,
    });
  } else if (action === 'reject') {
    order.status = 'Cancelled';
    order.cancellationReason = reason || 'Rejected by seller';
    pushNotification(db, {
      userId: order.customerId,
      role: 'customer',
      type: 'warning',
      title: `Order ${order.id} Cancelled`,
      message: `Seller could not fulfill order ${order.id}: ${order.cancellationReason}.`,
      orderId: order.id,
    });
  } else {
    return res.status(400).json({ error: 'Action must be "confirm" or "reject"' });
  }

  saveDb(db);
  res.json({ order });
});

// Warehouse Pick / Pack & Generate Shipment
app.post('/api/orders/:id/warehouse-process', authenticate, requireRole('admin', 'seller'), (req, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'seller' && order.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const { step, transportMode = 'Road' } = req.body || {};

  if (step === 'pick') {
    if (order.status !== 'Confirmed') {
      return res.status(400).json({ error: 'Order must be Confirmed before picking' });
    }
    order.warehouseStatus = 'Picked';
    order.status = 'Processing';
    saveDb(db);
    return res.json({ order });
  }

  if (step === 'pack') {
    if (!['Confirmed', 'Processing'].includes(order.status)) {
      return res.status(400).json({ error: 'Order must be Confirmed or Processing before packing' });
    }
    order.warehouseStatus = 'Packed';
    order.status = 'Ready for Shipment';

    // Automatically generate shipment if none exists yet for this order
    let shipment = db.shipments.find((s) => s.orderId === order.id && s.status !== 'Cancelled');
    if (!shipment) {
      const days = MODE_DEFAULT_DAYS[transportMode] || 3;
      const shipDate = new Date().toISOString().slice(0, 10);
      shipment = {
        id: generateId(db.shipments, 'SHP', 2001),
        trackingId: generateTrackingId(db.shipments),
        orderId: order.id,
        sellerId: order.sellerId,
        customerId: order.customerId,
        customerName: order.customerName,
        origin: order.pickupLocation,
        destination: order.deliveryAddress,
        weightKg: order.weightKg || order.quantity * 5,
        quantity: order.quantity,
        transportMode,
        estimatedTransitDays: days,
        shipmentDate: shipDate,
        expectedDeliveryDate: addDays(shipDate, days),
        vehicleId: null,
        driverId: null,
        status: 'Ready for Shipment',
        delayReason: '',
        trackingHistory: [
          {
            status: 'Ready for Shipment',
            timestamp: formatTimestamp(),
            note: `Picked & packed at warehouse (${order.warehouseId}); tracking ${generateTrackingId(db.shipments)} assigned`,
          },
        ],
      };
      // Keep trackingId consistent with note
      shipment.trackingHistory[0].note = `Picked & packed at warehouse (${order.warehouseId}); Tracking ID ${shipment.trackingId}`;
      db.shipments.unshift(shipment);

      pushNotification(db, {
        userId: order.customerId,
        role: 'customer',
        type: 'info',
        title: `Shipment ${shipment.id} Ready`,
        message: `Your order ${order.id} is packed and ready for dispatch. Tracking ID: ${shipment.trackingId}.`,
        shipmentId: shipment.id,
        orderId: order.id,
      });
    }

    saveDb(db);
    return res.json({ order, shipment });
  }

  return res.status(400).json({ error: 'Invalid warehouse step. Use "pick" or "pack".' });
});

// Customer cancels eligible order OR requests return if dispatched/delivered
app.post('/api/orders/:id/cancel-or-return', authenticate, requireRole('customer', 'seller', 'admin'), (req, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'customer' && order.customerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: not your order' });
  }
  if (req.user.role === 'seller' && order.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: not your order' });
  }

  const { reason } = req.body || {};
  const preDispatchStatuses = ['Pending', 'Confirmed', 'Processing', 'Ready for Shipment'];
  const postDispatchStatuses = ['Dispatched', 'In Transit', 'At Hub', 'Out for Delivery', 'Delayed', 'Delivery Failed', 'Delivered'];

  if (preDispatchStatuses.includes(order.status)) {
    // Release reserved stock if any
    if (order.productId && ['Reserved', 'Picked', 'Packed'].includes(order.warehouseStatus)) {
      const product = db.products.find((p) => p.id === order.productId);
      if (product) {
        product.reservedQty = Math.max(0, product.reservedQty - order.quantity);
      }
    }
    order.status = 'Cancelled';
    order.warehouseStatus = 'Released';
    order.cancellationReason = reason || 'Cancelled before dispatch';

    // Cancel any un-dispatched shipments linked to this order
    for (const s of db.shipments) {
      if (s.orderId === order.id && preDispatchStatuses.includes(s.status)) {
        s.status = 'Cancelled';
        s.trackingHistory.push({
          status: 'Cancelled',
          timestamp: formatTimestamp(),
          note: order.cancellationReason,
        });
      }
    }

    pushNotification(db, {
      userId: order.sellerId,
      role: 'seller',
      type: 'warning',
      title: `Order ${order.id} Cancelled`,
      message: `${order.customerName} cancelled order ${order.id}. Reserved stock released.`,
      orderId: order.id,
    });

    saveDb(db);
    return res.json({ order, mode: 'cancelled' });
  }

  if (order.status === 'Delivered' && req.body?.intent === 'cancel') {
    return res.status(400).json({
      error: 'Delivered orders cannot be cancelled. Please submit a Return Request instead.',
    });
  }

  if (postDispatchStatuses.includes(order.status)) {
    order.status = 'Return Requested';
    order.returnReason = reason || 'Return / post-dispatch cancellation requested';
    for (const s of db.shipments) {
      if (s.orderId === order.id && !['Cancelled', 'Returned'].includes(s.status)) {
        s.status = 'Return Requested';
        s.trackingHistory.push({
          status: 'Return Requested',
          timestamp: formatTimestamp(),
          note: order.returnReason,
        });
      }
    }

    pushNotification(db, {
      userId: order.sellerId,
      role: 'seller',
      type: 'warning',
      title: `Return Requested for ${order.id}`,
      message: `${order.customerName} requested a return/cancellation: ${order.returnReason}`,
      orderId: order.id,
    });

    saveDb(db);
    return res.json({ order, mode: 'return_requested' });
  }

  return res.status(400).json({ error: `Order cannot be cancelled or returned from "${order.status}"` });
});

// Approve Return (Seller or Admin)
app.post('/api/orders/:id/approve-return', authenticate, requireRole('seller', 'admin'), (req, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'seller' && order.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  if (order.status !== 'Return Requested') {
    return res.status(400).json({ error: 'Order does not have an active Return Request' });
  }

  order.status = 'Returned';
  if (order.productId) {
    const product = db.products.find((p) => p.id === order.productId);
    if (product) product.stockOnHand += order.quantity;
  }

  for (const s of db.shipments) {
    if (s.orderId === order.id) {
      s.status = 'Returned';
      s.trackingHistory.push({
        status: 'Returned',
        timestamp: formatTimestamp(),
        note: 'Return approved and inventory restocked',
      });
      const activeDisp = db.dispatches.find((d) => d.shipmentId === s.id && d.status === 'Active');
      if (activeDisp) releaseDispatchResources(db, activeDisp.id, 'Completed');
    }
  }

  pushNotification(db, {
    userId: order.customerId,
    role: 'customer',
    type: 'info',
    title: `Return Approved for ${order.id}`,
    message: `Your return request for order ${order.id} has been completed.`,
    orderId: order.id,
  });

  saveDb(db);
  res.json({ order });
});

// Customer confirms delivery receipt
app.post('/api/orders/:id/confirm-delivery', authenticate, requireRole('customer', 'admin'), (req, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (req.user.role === 'customer' && order.customerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  order.deliveryConfirmedByCustomer = true;
  order.status = 'Delivered';

  for (const s of db.shipments) {
    if (s.orderId === order.id && s.status !== 'Delivered' && s.status !== 'Cancelled') {
      s.status = 'Delivered';
      s.trackingHistory.push({
        status: 'Delivered',
        timestamp: formatTimestamp(),
        note: `Delivery confirmed by customer (${order.customerName})`,
      });
      const activeDisp = db.dispatches.find((d) => d.shipmentId === s.id && d.status === 'Active');
      if (activeDisp) releaseDispatchResources(db, activeDisp.id, 'Completed');
    }
  }

  pushNotification(db, {
    userId: order.sellerId,
    role: 'seller',
    type: 'success',
    title: `Delivery Confirmed (${order.id})`,
    message: `${order.customerName} confirmed receipt of order ${order.id}.`,
    orderId: order.id,
  });

  saveDb(db);
  res.json({ order });
});

// --- SHIPMENTS ---
app.post('/api/shipments', authenticate, requireRole('admin', 'seller'), (req, res) => {
  const db = loadDb();
  const {
    orderId,
    customerName,
    origin,
    destination,
    shipmentDate,
    expectedDeliveryDate,
    transportMode = 'Road',
    quantity,
    weightKg,
    status = 'Pending',
  } = req.body || {};

  const order = orderId ? db.orders.find((o) => o.id === orderId) : null;
  if (req.user.role === 'seller' && order && order.sellerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const shipDate = shipmentDate || new Date().toISOString().slice(0, 10);
  const days = MODE_DEFAULT_DAYS[transportMode] || 3;
  const trackingId = generateTrackingId(db.shipments);

  const shipment = {
    id: generateId(db.shipments, 'SHP', 2001),
    trackingId,
    orderId: order ? order.id : orderId || null,
    sellerId: order ? order.sellerId : req.user.role === 'seller' ? req.user.id : null,
    customerId: order ? order.customerId : null,
    customerName: customerName?.trim() || order?.customerName || 'Direct Consignee',
    origin: origin?.trim() || order?.pickupLocation || 'Chennai, TN',
    destination: destination?.trim() || order?.deliveryAddress || 'Bengaluru, KA',
    weightKg: Number(weightKg) || (order ? Math.round(order.weightKg / 2) : 100),
    quantity: Number(quantity) || order?.quantity || 1,
    transportMode,
    estimatedTransitDays: days,
    shipmentDate: shipDate,
    expectedDeliveryDate: expectedDeliveryDate || addDays(shipDate, days),
    vehicleId: null,
    driverId: null,
    status,
    delayReason: '',
    trackingHistory: [
      {
        status,
        timestamp: formatTimestamp(),
        note: `Shipment created (${trackingId})${order ? ` for ${order.id}` : ''}`,
      },
    ],
  };

  db.shipments.unshift(shipment);
  saveDb(db);
  res.status(201).json({ shipment });
});

app.patch('/api/shipments/:id/status', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const shipment = db.shipments.find((s) => s.id === req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

  const { status, note, delayReason, revisedEta } = req.body || {};
  if (!status) return res.status(400).json({ error: 'Status is required' });

  if (status !== shipment.status) {
    const allowed = VALID_SHIPMENT_TRANSITIONS[shipment.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        error: `Invalid transition from "${shipment.status}" to "${status}". Allowed: ${allowed.join(', ') || 'None'}`,
      });
    }
  }

  shipment.status = status;
  if (delayReason !== undefined) shipment.delayReason = delayReason;
  if (revisedEta) shipment.expectedDeliveryDate = revisedEta;

  const checkpointNote =
    note?.trim() ||
    (status === 'Delayed' && delayReason
      ? `Delayed: ${delayReason}${revisedEta ? ` (Revised ETA: ${revisedEta})` : ''}`
      : `Checkpoint updated to ${status}`);

  shipment.trackingHistory.push({
    status,
    timestamp: formatTimestamp(),
    note: checkpointNote,
  });

  if (status === 'Delivered') {
    const activeDisp = db.dispatches.find((d) => d.shipmentId === shipment.id && d.status === 'Active');
    if (activeDisp) releaseDispatchResources(db, activeDisp.id, 'Completed');
  }

  syncOrderFromShipments(db, shipment.orderId);

  // Notify customer and seller
  const notifType =
    status === 'Delayed' || status === 'Delivery Failed'
      ? 'delay'
      : status === 'Delivered'
      ? 'success'
      : 'info';

  const notifMsg = `${shipment.id} (${shipment.trackingId}) is now ${status}. ${checkpointNote}`;
  pushNotification(db, {
    userId: shipment.customerId,
    role: 'customer',
    type: notifType,
    title: `Shipment ${shipment.id}: ${status}`,
    message: notifMsg,
    shipmentId: shipment.id,
    orderId: shipment.orderId,
  });
  pushNotification(db, {
    userId: shipment.sellerId,
    role: 'seller',
    type: notifType,
    title: `Shipment ${shipment.id}: ${status}`,
    message: notifMsg,
    shipmentId: shipment.id,
    orderId: shipment.orderId,
  });

  saveDb(db);
  res.json({ shipment });
});

app.delete('/api/shipments/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const idx = db.shipments.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Shipment not found' });

  const activeDisp = db.dispatches.find((d) => d.shipmentId === req.params.id && d.status === 'Active');
  if (activeDisp) releaseDispatchResources(db, activeDisp.id, 'Released');

  db.dispatches = db.dispatches.filter((d) => d.shipmentId !== req.params.id);
  db.shipments.splice(idx, 1);
  saveDb(db);
  res.json({ ok: true });
});

// --- FLEET (VEHICLES & DRIVERS) ---
app.post('/api/vehicles', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const { regNumber, type, transportMode = 'Road', capacity, capacityKg, availability = 'Available' } =
    req.body || {};
  if (!regNumber?.trim() || !capacity?.trim()) {
    return res.status(400).json({ error: 'Registration number and capacity are required' });
  }
  const vehicle = {
    id: generateId(db.vehicles, 'VEH', 101),
    regNumber: regNumber.trim(),
    type: type || 'Heavy Truck (16T)',
    transportMode,
    capacity: capacity.trim(),
    capacityKg: Number(capacityKg) || 16000,
    availability,
  };
  db.vehicles.unshift(vehicle);
  saveDb(db);
  res.status(201).json({ vehicle });
});

app.patch('/api/vehicles/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const v = db.vehicles.find((veh) => veh.id === req.params.id);
  if (!v) return res.status(404).json({ error: 'Vehicle not found' });
  Object.assign(v, req.body);
  saveDb(db);
  res.json({ vehicle: v });
});

app.delete('/api/vehicles/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  if (db.dispatches.some((d) => d.vehicleId === req.params.id && d.status === 'Active')) {
    return res.status(400).json({ error: 'Cannot delete vehicle with active dispatch' });
  }
  db.vehicles = db.vehicles.filter((v) => v.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/drivers', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const { name, contact, licenseNumber, availability = 'Available' } = req.body || {};
  if (!name?.trim() || !contact?.trim() || !licenseNumber?.trim()) {
    return res.status(400).json({ error: 'Name, contact, and license number are required' });
  }
  const driver = {
    id: generateId(db.drivers, 'DRV', 201),
    name: name.trim(),
    contact: contact.trim(),
    licenseNumber: licenseNumber.trim(),
    availability,
  };
  db.drivers.unshift(driver);
  saveDb(db);
  res.status(201).json({ driver });
});

app.patch('/api/drivers/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const d = db.drivers.find((drv) => drv.id === req.params.id);
  if (!d) return res.status(404).json({ error: 'Driver not found' });
  Object.assign(d, req.body);
  saveDb(db);
  res.json({ driver: d });
});

app.delete('/api/drivers/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  if (db.dispatches.some((d) => d.driverId === req.params.id && d.status === 'Active')) {
    return res.status(400).json({ error: 'Cannot delete driver with active dispatch' });
  }
  db.drivers = db.drivers.filter((d) => d.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// --- DISPATCH & REASSIGNMENT ---
app.post('/api/dispatches', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const { shipmentId, driverId, vehicleId, transportMode, estimatedTransitDays, notes = '' } =
    req.body || {};

  const shipment = db.shipments.find((s) => s.id === shipmentId);
  const driver = db.drivers.find((d) => d.id === driverId);
  const vehicle = db.vehicles.find((v) => v.id === vehicleId);

  if (!shipment || !driver || !vehicle) {
    return res.status(400).json({ error: 'Invalid shipment, driver, or vehicle' });
  }
  if (db.dispatches.some((d) => d.shipmentId === shipmentId && d.status === 'Active')) {
    return res.status(400).json({ error: `Shipment ${shipmentId} already has an active dispatch` });
  }
  if (driver.availability !== 'Available') {
    return res.status(400).json({ error: `Driver ${driver.name} is not available` });
  }
  if (vehicle.availability !== 'Available') {
    return res.status(400).json({ error: `Vehicle ${vehicle.regNumber} is not available` });
  }
  if (vehicle.capacityKg && shipment.weightKg && vehicle.capacityKg < shipment.weightKg) {
    return res.status(400).json({
      error: `Capacity exceeded: Shipment is ${shipment.weightKg} kg, vehicle max is ${vehicle.capacityKg} kg`,
    });
  }

  const mode = transportMode || vehicle.transportMode || shipment.transportMode || 'Road';
  const transitDays = Number(estimatedTransitDays) || MODE_DEFAULT_DAYS[mode] || 3;
  const now = formatTimestamp();
  const today = new Date().toISOString().slice(0, 10);

  const dispatch = {
    id: generateId(db.dispatches, 'DSP', 3001),
    shipmentId,
    driverId,
    vehicleId,
    transportMode: mode,
    estimatedTransitDays: transitDays,
    assignedAt: now,
    status: 'Active',
    notes: notes || `${mode} dispatch via ${vehicle.regNumber}`,
  };

  db.dispatches.unshift(dispatch);
  driver.availability = 'On Trip';
  vehicle.availability = 'On Trip';

  shipment.driverId = driverId;
  shipment.vehicleId = vehicleId;
  shipment.transportMode = mode;
  shipment.estimatedTransitDays = transitDays;
  shipment.expectedDeliveryDate = addDays(today, transitDays);
  shipment.status = 'Dispatched';
  shipment.trackingHistory.push({
    status: 'Dispatched',
    timestamp: now,
    note: `Dispatched via ${mode} (${vehicle.regNumber}, Driver: ${driver.name}). ETA: ${shipment.expectedDeliveryDate}`,
  });

  // Update order fulfilled quantities & stock on hand when dispatched
  if (shipment.orderId) {
    const order = db.orders.find((o) => o.id === shipment.orderId);
    if (order) {
      order.warehouseStatus = 'Dispatched';
      order.fulfilledQty = Math.min(order.quantity, (order.fulfilledQty || 0) + (shipment.quantity || order.quantity));
      if (order.productId) {
        const product = db.products.find((p) => p.id === order.productId);
        if (product) {
          const deduct = shipment.quantity || order.quantity;
          product.stockOnHand = Math.max(0, product.stockOnHand - deduct);
          product.reservedQty = Math.max(0, product.reservedQty - deduct);
        }
      }
      syncOrderFromShipments(db, order.id);
    }
  }

  pushNotification(db, {
    userId: shipment.customerId,
    role: 'customer',
    type: 'info',
    title: `Shipment ${shipment.id} Dispatched`,
    message: `Dispatched via ${mode}. Tracking ID: ${shipment.trackingId}. Expected delivery: ${shipment.expectedDeliveryDate}.`,
    shipmentId: shipment.id,
    orderId: shipment.orderId,
  });
  pushNotification(db, {
    userId: shipment.sellerId,
    role: 'seller',
    type: 'info',
    title: `Shipment ${shipment.id} Dispatched`,
    message: `Assigned ${driver.name} (${vehicle.regNumber}). ETA: ${shipment.expectedDeliveryDate}.`,
    shipmentId: shipment.id,
    orderId: shipment.orderId,
  });

  saveDb(db);
  res.status(201).json({ dispatch, shipment });
});

// Reassign vehicle/driver on delay or breakdown
app.post('/api/dispatches/:id/reassign', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const current = db.dispatches.find((d) => d.id === req.params.id && d.status === 'Active');
  if (!current) return res.status(404).json({ error: 'Active dispatch not found' });

  const { driverId, vehicleId, reason } = req.body || {};
  const newDriver = db.drivers.find((d) => d.id === driverId);
  const newVehicle = db.vehicles.find((v) => v.id === vehicleId);
  const shipment = db.shipments.find((s) => s.id === current.shipmentId);

  if (!newDriver || newDriver.availability !== 'Available') {
    return res.status(400).json({ error: 'Selected replacement driver is not available' });
  }
  if (!newVehicle || newVehicle.availability !== 'Available') {
    return res.status(400).json({ error: 'Selected replacement vehicle is not available' });
  }

  // Release old resources
  releaseDispatchResources(db, current.id, 'Reassigned');

  const now = formatTimestamp();
  const replacement = {
    id: generateId(db.dispatches, 'DSP', 3001),
    shipmentId: current.shipmentId,
    driverId,
    vehicleId,
    transportMode: newVehicle.transportMode || current.transportMode,
    estimatedTransitDays: current.estimatedTransitDays,
    assignedAt: now,
    status: 'Active',
    notes: reason || `Reassigned from ${current.id}`,
  };

  db.dispatches.unshift(replacement);
  newDriver.availability = 'On Trip';
  newVehicle.availability = 'On Trip';

  if (shipment) {
    shipment.driverId = driverId;
    shipment.vehicleId = vehicleId;
    shipment.status = 'In Transit';
    shipment.trackingHistory.push({
      status: 'In Transit',
      timestamp: now,
      note: `Fleet reassigned to ${newDriver.name} (${newVehicle.regNumber})${reason ? `: ${reason}` : ''}`,
    });
    syncOrderFromShipments(db, shipment.orderId);
  }

  saveDb(db);
  res.json({ dispatch: replacement, shipment });
});

app.post('/api/dispatches/:id/release', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDb();
  const target = db.dispatches.find((d) => d.id === req.params.id && d.status === 'Active');
  if (!target) return res.status(404).json({ error: 'Active dispatch not found' });

  const { markDelivered } = req.body || {};
  const now = formatTimestamp();
  releaseDispatchResources(db, target.id, markDelivered ? 'Completed' : 'Released');

  const shipment = db.shipments.find((s) => s.id === target.shipmentId);
  if (shipment) {
    if (markDelivered) {
      shipment.status = 'Delivered';
      shipment.trackingHistory.push({
        status: 'Delivered',
        timestamp: now,
        note: 'Marked delivered and dispatch completed',
      });
    } else {
      shipment.driverId = null;
      shipment.vehicleId = null;
      shipment.status = 'Ready for Shipment';
      shipment.trackingHistory.push({
        status: 'Ready for Shipment',
        timestamp: now,
        note: `Dispatch ${target.id} released; awaiting reassignment`,
      });
    }
    syncOrderFromShipments(db, shipment.orderId);
  }

  saveDb(db);
  res.json({ ok: true, shipment });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_PATH = path.resolve(__dirname, '../dist');
if (fs.existsSync(DIST_PATH)) {
  app.use(express.static(DIST_PATH));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_PATH, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  loadDb();
  console.log(`LOGITRACK shared API server running on http://${HOST}:${PORT}`);
});
