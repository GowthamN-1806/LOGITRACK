import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { apiRequest, getToken, setToken } from '../api/client';

const LogisticsContext = createContext(null);

const EMPTY_STATE = {
  user: null,
  users: [],
  warehouses: [],
  products: [],
  orders: [],
  shipments: [],
  vehicles: [],
  drivers: [],
  dispatches: [],
  notifications: [],
};

export function LogisticsProvider({ children }) {
  const [state, setState] = useState(EMPTY_STATE);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [toasts, setToasts] = useState([]);
  const versionRef = useRef(null);
  const inflightRef = useRef(false);

  const addToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refresh = useCallback(
    async (silent = false, force = false) => {
      if (!getToken()) {
        versionRef.current = null;
        setState(EMPTY_STATE);
        setLoading(false);
        return;
      }
      if (silent && inflightRef.current) return;
      inflightRef.current = true;
      if (!silent) setLoading(true);

      try {
        const query =
          !force && versionRef.current !== null ? `?v=${versionRef.current}` : '';
        const data = await apiRequest(`/bootstrap${query}`);
        if (data.unchanged) {
          return;
        }
        if (data.version !== undefined) {
          versionRef.current = data.version;
        }
        setState({
          user: data.user || null,
          users: data.users || [],
          warehouses: data.warehouses || [],
          products: data.products || [],
          orders: data.orders || [],
          shipments: data.shipments || [],
          vehicles: data.vehicles || [],
          drivers: data.drivers || [],
          dispatches: data.dispatches || [],
          notifications: data.notifications || [],
        });
      } catch (err) {
        if (err.status === 401) {
          versionRef.current = null;
          setToken(null);
          setState(EMPTY_STATE);
        } else if (!silent) {
          addToast(err.message, 'error');
        }
      } finally {
        inflightRef.current = false;
        if (!silent) setLoading(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    refresh(false, true);
  }, [refresh]);

  const userId = state.user?.id || null;

  // Efficient versioned background sync (every 15s + on tab focus)
  useEffect(() => {
    if (!userId) return;
    const timer = setInterval(() => {
      refresh(true, false);
    }, 15000);
    const onFocus = () => refresh(true, false);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [userId, refresh]);

  const runAction = useCallback(
    async (fn, successMsg) => {
      try {
        const res = await fn();
        await refresh(true, true);
        if (successMsg) addToast(successMsg);
        return { ok: true, data: res };
      } catch (err) {
        addToast(err.message || 'Operation failed', 'error');
        return { ok: false, error: err.message };
      }
    },
    [refresh, addToast]
  );

  // --- AUTH ---
  const login = useCallback(
    async (email, password, expectedRole = null) => {
      try {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password,
            ...(expectedRole ? { expectedRole } : {}),
          }),
        });
        versionRef.current = null;
        setToken(res.token);
        await refresh(true, true);
        addToast(`Signed in as ${res.user.name}`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [refresh, addToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    versionRef.current = null;
    setToken(null);
    window.location.hash = '';
    setState(EMPTY_STATE);
    addToast('Signed out', 'info');
  }, [addToast]);

  // --- PRODUCTS ---
  const addProduct = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/products', { method: 'POST', body: JSON.stringify(payload) }),
        'Product added to warehouse catalog'
      ),
    [runAction]
  );

  const updateProduct = useCallback(
    (id, payload) =>
      runAction(
        () => apiRequest(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
        `Product ${id} updated`
      ),
    [runAction]
  );

  const deleteProduct = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/products/${id}`, { method: 'DELETE' }),
        `Product ${id} removed`
      ),
    [runAction]
  );

  // --- WAREHOUSES ---
  const addWarehouse = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/warehouses', { method: 'POST', body: JSON.stringify(payload) }),
        'Warehouse added'
      ),
    [runAction]
  );

  // --- ORDERS ---
  const addOrder = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) }),
        'Order placed successfully'
      ),
    [runAction]
  );

  const updateOrder = useCallback(
    (id, payload) =>
      runAction(
        () => apiRequest(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
        `Order ${id} updated`
      ),
    [runAction]
  );

  const deleteOrder = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/orders/${id}`, { method: 'DELETE' }),
        `Order ${id} deleted`
      ),
    [runAction]
  );

  const decideOrder = useCallback(
    (id, action, reason = '') =>
      runAction(
        () =>
          apiRequest(`/orders/${id}/decision`, {
            method: 'POST',
            body: JSON.stringify({ action, reason }),
          }),
        action === 'confirm'
          ? `Order ${id} confirmed & stock reserved`
          : `Order ${id} rejected`
      ),
    [runAction]
  );

  const processWarehouseOrder = useCallback(
    (id, step, transportMode = 'Road') =>
      runAction(
        () =>
          apiRequest(`/orders/${id}/warehouse-process`, {
            method: 'POST',
            body: JSON.stringify({ step, transportMode }),
          }),
        step === 'pick'
          ? `Order ${id} picked at warehouse`
          : `Order ${id} packed & shipment generated`
      ),
    [runAction]
  );

  const cancelOrReturnOrder = useCallback(
    (id, reason, intent = 'cancel') =>
      runAction(
        () =>
          apiRequest(`/orders/${id}/cancel-or-return`, {
            method: 'POST',
            body: JSON.stringify({ reason, intent }),
          }),
        'Order cancellation / return request submitted'
      ),
    [runAction]
  );

  const approveReturn = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/orders/${id}/approve-return`, { method: 'POST' }),
        `Return approved & restocked for ${id}`
      ),
    [runAction]
  );

  const confirmDelivery = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/orders/${id}/confirm-delivery`, { method: 'POST' }),
        `Delivery confirmed for ${id}`
      ),
    [runAction]
  );

  // --- SHIPMENTS ---
  const addShipment = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/shipments', { method: 'POST', body: JSON.stringify(payload) }),
        'Shipment created'
      ),
    [runAction]
  );

  const updateShipmentStatus = useCallback(
    (id, status, extra = {}) =>
      runAction(
        () =>
          apiRequest(`/shipments/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, ...extra }),
          }),
        `Shipment ${id} updated to ${status}`
      ),
    [runAction]
  );

  const deleteShipment = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/shipments/${id}`, { method: 'DELETE' }),
        `Shipment ${id} deleted`
      ),
    [runAction]
  );

  // --- FLEET ---
  const addVehicle = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
        'Vehicle added'
      ),
    [runAction]
  );

  const updateVehicle = useCallback(
    (id, payload) =>
      runAction(
        () => apiRequest(`/vehicles/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
        `Vehicle ${id} updated`
      ),
    [runAction]
  );

  const deleteVehicle = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/vehicles/${id}`, { method: 'DELETE' }),
        `Vehicle ${id} deleted`
      ),
    [runAction]
  );

  const addDriver = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/drivers', { method: 'POST', body: JSON.stringify(payload) }),
        'Driver added'
      ),
    [runAction]
  );

  const updateDriver = useCallback(
    (id, payload) =>
      runAction(
        () => apiRequest(`/drivers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
        `Driver ${id} updated`
      ),
    [runAction]
  );

  const deleteDriver = useCallback(
    (id) =>
      runAction(
        () => apiRequest(`/drivers/${id}`, { method: 'DELETE' }),
        `Driver ${id} deleted`
      ),
    [runAction]
  );

  // --- DISPATCH ---
  const assignDispatch = useCallback(
    (payload) =>
      runAction(
        () => apiRequest('/dispatches', { method: 'POST', body: JSON.stringify(payload) }),
        `Shipment ${payload.shipmentId} dispatched`
      ),
    [runAction]
  );

  const reassignDispatch = useCallback(
    (dispatchId, payload) =>
      runAction(
        () =>
          apiRequest(`/dispatches/${dispatchId}/reassign`, {
            method: 'POST',
            body: JSON.stringify(payload),
          }),
        'Fleet reassigned successfully'
      ),
    [runAction]
  );

  const releaseDispatch = useCallback(
    (dispatchId, markDelivered = false) =>
      runAction(
        () =>
          apiRequest(`/dispatches/${dispatchId}/release`, {
            method: 'POST',
            body: JSON.stringify({ markDelivered }),
          }),
        markDelivered ? 'Delivery completed & fleet released' : 'Dispatch released'
      ),
    [runAction]
  );

  // --- NOTIFICATIONS ---
  const markNotificationRead = useCallback(
    (id) => runAction(() => apiRequest(`/notifications/${id}/read`, { method: 'POST' })),
    [runAction]
  );

  const markAllNotificationsRead = useCallback(
    () => runAction(() => apiRequest('/notifications/read-all', { method: 'POST' })),
    [runAction]
  );

  const contextValue = useMemo(
    () => ({
      ...state,
      loading,
      toasts,
      addToast,
      removeToast,
      refresh,
      login,
      logout,
      addProduct,
      updateProduct,
      deleteProduct,
      addWarehouse,
      addOrder,
      updateOrder,
      deleteOrder,
      decideOrder,
      processWarehouseOrder,
      cancelOrReturnOrder,
      approveReturn,
      confirmDelivery,
      addShipment,
      updateShipmentStatus,
      deleteShipment,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      addDriver,
      updateDriver,
      deleteDriver,
      assignDispatch,
      reassignDispatch,
      releaseDispatch,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      state,
      loading,
      toasts,
      addToast,
      removeToast,
      refresh,
      login,
      logout,
      addProduct,
      updateProduct,
      deleteProduct,
      addWarehouse,
      addOrder,
      updateOrder,
      deleteOrder,
      decideOrder,
      processWarehouseOrder,
      cancelOrReturnOrder,
      approveReturn,
      confirmDelivery,
      addShipment,
      updateShipmentStatus,
      deleteShipment,
      addVehicle,
      updateVehicle,
      deleteVehicle,
      addDriver,
      updateDriver,
      deleteDriver,
      assignDispatch,
      reassignDispatch,
      releaseDispatch,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return (
    <LogisticsContext.Provider value={contextValue}>
      {children}
    </LogisticsContext.Provider>
  );
}

export function useLogistics() {
  const ctx = useContext(LogisticsContext);
  if (!ctx) {
    throw new Error('useLogistics must be used inside LogisticsProvider');
  }
  return ctx;
}
