import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  USERS,
  WAREHOUSES,
  PRODUCTS,
  VEHICLES,
  DRIVERS,
  ORDERS,
  SHIPMENTS,
  DISPATCHES,
  NOTIFICATIONS,
} from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.join(__dirname, 'db.json');
const DB_PATH = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : DEFAULT_DB_PATH;

let cachedDb = null;
let dbVersion = 1;

export function getDbVersion() {
  return dbVersion;
}

export const ALL_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready for Shipment',
  'Dispatched',
  'In Transit',
  'At Hub',
  'Out for Delivery',
  'Delivered',
  'Delayed',
  'Delivery Failed',
  'Cancelled',
  'Return Requested',
  'Returned',
];

export const TRANSPORT_MODES = ['Road', 'Rail', 'Air'];

export const MODE_DEFAULT_DAYS = {
  Air: 1,
  Rail: 2,
  Road: 3,
};

export const VALID_SHIPMENT_TRANSITIONS = {
  Pending: ['Confirmed', 'Ready for Shipment', 'Dispatched', 'Cancelled'],
  Confirmed: ['Processing', 'Ready for Shipment', 'Dispatched', 'Cancelled'],
  Processing: ['Ready for Shipment', 'Dispatched', 'Cancelled'],
  'Ready for Shipment': ['Dispatched', 'Cancelled'],
  Dispatched: ['In Transit', 'At Hub', 'Delayed', 'Delivery Failed', 'Out for Delivery', 'Delivered'],
  'In Transit': ['At Hub', 'Out for Delivery', 'Delayed', 'Delivery Failed', 'Delivered'],
  'At Hub': ['In Transit', 'Out for Delivery', 'Delayed', 'Delivery Failed', 'Delivered'],
  'Out for Delivery': ['Delivered', 'Delayed', 'Delivery Failed'],
  Delayed: ['In Transit', 'At Hub', 'Out for Delivery', 'Delivered', 'Delivery Failed'],
  'Delivery Failed': ['Out for Delivery', 'In Transit', 'Delayed', 'Returned'],
  Delivered: ['Return Requested'],
  'Return Requested': ['Returned'],
  Returned: [],
  Cancelled: [],
};

export function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function addDays(dateStr, days) {
  const base = dateStr ? new Date(dateStr) : new Date();
  const next = new Date(base.getTime() + Number(days || 3) * 86400000);
  return next.toISOString().slice(0, 10);
}

export function generateId(items, prefix, startNum) {
  let maxNum = startNum - 1;
  for (const item of items) {
    if (typeof item.id === 'string' && item.id.startsWith(`${prefix}-`)) {
      const parsed = parseInt(item.id.slice(prefix.length + 1), 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export function generateTrackingId(shipments) {
  let maxNum = 884200;
  for (const s of shipments) {
    if (typeof s.trackingId === 'string' && s.trackingId.startsWith('TRK-')) {
      const parsed = parseInt(s.trackingId.slice(4), 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) maxNum = parsed;
    }
  }
  return `TRK-${maxNum + 1}`;
}

function createInitialDb() {
  return {
    users: USERS,
    warehouses: WAREHOUSES,
    products: PRODUCTS,
    vehicles: VEHICLES,
    drivers: DRIVERS,
    orders: ORDERS,
    shipments: SHIPMENTS,
    dispatches: DISPATCHES,
    notifications: NOTIFICATIONS,
    sessions: {},
  };
}

export function loadDb() {
  if (cachedDb) return cachedDb;
  try {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH) && DB_PATH !== DEFAULT_DB_PATH && fs.existsSync(DEFAULT_DB_PATH)) {
      fs.copyFileSync(DEFAULT_DB_PATH, DB_PATH);
    }
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.shipments)) {
        cachedDb = parsed;
        return cachedDb;
      }
    }
  } catch (err) {
    console.warn('Error reading db.json, reinitializing:', err);
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

export function saveDb(db) {
  cachedDb = db;
  dbVersion += 1;
  fs.promises
    .writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf-8')
    .catch((err) => console.error('Failed to persist db.json:', err));
}

export function pushNotification(db, { userId, role, type, title, message, shipmentId = null, orderId = null }) {
  if (!userId) return;
  const note = {
    id: generateId(db.notifications, 'NTF', 9001),
    userId,
    role,
    type,
    title,
    message,
    shipmentId,
    orderId,
    timestamp: formatTimestamp(),
    read: false,
  };
  db.notifications.unshift(note);
}

export function releaseDispatchResources(db, dispatchId, newDispatchStatus = 'Completed') {
  const target = db.dispatches.find((d) => d.id === dispatchId);
  if (!target || target.status !== 'Active') return;
  target.status = newDispatchStatus;

  const vehicleBusy = db.dispatches.some(
    (d) => d.status === 'Active' && d.vehicleId === target.vehicleId
  );
  const driverBusy = db.dispatches.some(
    (d) => d.status === 'Active' && d.driverId === target.driverId
  );

  if (!vehicleBusy) {
    const v = db.vehicles.find((veh) => veh.id === target.vehicleId);
    if (v) v.availability = 'Available';
  }
  if (!driverBusy) {
    const dr = db.drivers.find((drv) => drv.id === target.driverId);
    if (dr) dr.availability = 'Available';
  }
}

export function syncOrderFromShipments(db, orderId) {
  if (!orderId) return;
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return;
  const orderShipments = db.shipments.filter((s) => s.orderId === orderId);
  if (orderShipments.length === 0) return;

  const allDelivered = orderShipments.every((s) => s.status === 'Delivered');
  const anyReturned = orderShipments.some((s) => s.status === 'Returned');
  const anyReturnReq = orderShipments.some((s) => s.status === 'Return Requested');
  const anyDelayed = orderShipments.some((s) => s.status === 'Delayed');
  const anyFailed = orderShipments.some((s) => s.status === 'Delivery Failed');
  const anyOut = orderShipments.some((s) => s.status === 'Out for Delivery');
  const anyInTransit = orderShipments.some((s) =>
    ['In Transit', 'At Hub'].includes(s.status)
  );
  const anyDispatched = orderShipments.some((s) => s.status === 'Dispatched');

  if (allDelivered) order.status = 'Delivered';
  else if (anyReturned) order.status = 'Returned';
  else if (anyReturnReq) order.status = 'Return Requested';
  else if (anyFailed) order.status = 'Delivery Failed';
  else if (anyDelayed) order.status = 'Delayed';
  else if (anyOut) order.status = 'Out for Delivery';
  else if (anyInTransit) order.status = 'In Transit';
  else if (anyDispatched) order.status = 'Dispatched';
}
