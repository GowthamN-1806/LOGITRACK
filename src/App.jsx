import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { LogisticsProvider, useLogistics } from './context/LogisticsContext';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { ToastContainer } from './components/ui/ToastContainer';
import { LoginPage } from './pages/LoginPage';

// Lazy-load portal modules for smaller initial JS bundle and faster first paint
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const OrdersPage = lazy(() =>
  import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const ShipmentsPage = lazy(() =>
  import('./pages/ShipmentsPage').then((m) => ({ default: m.ShipmentsPage }))
);
const WarehousesPage = lazy(() =>
  import('./pages/WarehousesPage').then((m) => ({ default: m.WarehousesPage }))
);
const FleetPage = lazy(() =>
  import('./pages/FleetPage').then((m) => ({ default: m.FleetPage }))
);
const DispatchPage = lazy(() =>
  import('./pages/DispatchPage').then((m) => ({ default: m.DispatchPage }))
);
const TrackingPage = lazy(() =>
  import('./pages/TrackingPage').then((m) => ({ default: m.TrackingPage }))
);
const UsersPage = lazy(() =>
  import('./pages/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const SellerDashboardPage = lazy(() =>
  import('./pages/seller/SellerDashboardPage').then((m) => ({
    default: m.SellerDashboardPage,
  }))
);
const SellerProductsPage = lazy(() =>
  import('./pages/seller/SellerProductsPage').then((m) => ({
    default: m.SellerProductsPage,
  }))
);
const SellerOrdersPage = lazy(() =>
  import('./pages/seller/SellerOrdersPage').then((m) => ({
    default: m.SellerOrdersPage,
  }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/customer/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  }))
);
const CustomerCatalogPage = lazy(() =>
  import('./pages/customer/CustomerCatalogPage').then((m) => ({
    default: m.CustomerCatalogPage,
  }))
);
const CustomerOrdersPage = lazy(() =>
  import('./pages/customer/CustomerOrdersPage').then((m) => ({
    default: m.CustomerOrdersPage,
  }))
);

const ALLOWED_PAGES = {
  admin: new Set([
    'dashboard',
    'orders',
    'shipments',
    'warehouses',
    'fleet',
    'dispatch',
    'tracking',
    'users',
    'reports',
  ]),
  seller: new Set([
    'seller-dashboard',
    'seller-products',
    'seller-orders',
    'tracking',
    'reports',
  ]),
  customer: new Set([
    'customer-dashboard',
    'customer-catalog',
    'customer-orders',
    'tracking',
  ]),
};

function defaultPageForRole(role) {
  if (role === 'seller') return 'seller-dashboard';
  if (role === 'customer') return 'customer-dashboard';
  return 'dashboard';
}

function parseRouteFromHash(role) {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  const [pagePart, paramPart] = raw.split('/');
  const allowed = ALLOWED_PAGES[role];
  if (allowed && allowed.has(pagePart)) {
    return { page: pagePart, trackId: paramPart ? decodeURIComponent(paramPart) : '' };
  }
  return { page: defaultPageForRole(role), trackId: '' };
}

function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-white border border-[#DCE4F0]"
          />
        ))}
      </div>
      <div className="h-72 rounded-2xl bg-white border border-[#DCE4F0]" />
    </div>
  );
}

function AppShell() {
  const { user, loading } = useLogistics();
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [trackedShipmentId, setTrackedShipmentId] = useState('');

  // Sync route on login / role change & browser back/forward
  useEffect(() => {
    if (!user?.role) return;
    const syncFromHash = () => {
      const { page, trackId } = parseRouteFromHash(user.role);
      setActivePage(page);
      if (trackId) setTrackedShipmentId(trackId);
      const targetHash = trackId
        ? `#/${page}/${encodeURIComponent(trackId)}`
        : `#/${page}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [user?.id, user?.role]);

  const navigate = useCallback(
    (pageId, trackId = '') => {
      if (!user?.role) return;
      const allowed = ALLOWED_PAGES[user.role];
      const nextPage = allowed?.has(pageId) ? pageId : defaultPageForRole(user.role);
      setActivePage(nextPage);
      if (trackId) setTrackedShipmentId(trackId);
      const nextHash = trackId
        ? `#/${nextPage}/${encodeURIComponent(trackId)}`
        : `#/${nextPage}`;
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
    },
    [user?.role]
  );

  const handleTrackShipment = useCallback(
    (shipmentId) => {
      navigate('tracking', shipmentId);
    },
    [navigate]
  );

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] p-8">
        <div className="max-w-[1440px] mx-auto">
          <PageSkeleton />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginPage />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardPage
            onNavigate={navigate}
            onTrackShipment={handleTrackShipment}
          />
        );
      case 'orders':
        return <OrdersPage />;
      case 'shipments':
        return <ShipmentsPage onTrackShipment={handleTrackShipment} />;
      case 'warehouses':
        return <WarehousesPage />;
      case 'fleet':
        return <FleetPage />;
      case 'dispatch':
        return <DispatchPage />;
      case 'users':
        return <UsersPage />;
      case 'reports':
        return <ReportsPage />;
      case 'tracking':
        return <TrackingPage initialShipmentId={trackedShipmentId} />;
      case 'seller-dashboard':
        return (
          <SellerDashboardPage
            onNavigate={navigate}
            onTrackShipment={handleTrackShipment}
          />
        );
      case 'seller-products':
        return <SellerProductsPage />;
      case 'seller-orders':
        return <SellerOrdersPage onTrackShipment={handleTrackShipment} />;
      case 'customer-dashboard':
        return (
          <CustomerDashboardPage
            onNavigate={navigate}
            onTrackShipment={handleTrackShipment}
          />
        );
      case 'customer-catalog':
        return <CustomerCatalogPage onNavigate={navigate} />;
      case 'customer-orders':
        return <CustomerOrdersPage onTrackShipment={handleTrackShipment} />;
      default:
        return (
          <DashboardPage
            onNavigate={navigate}
            onTrackShipment={handleTrackShipment}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] text-[#182B49]">
      <Sidebar
        role={user.role}
        activePage={activePage}
        onNavigate={navigate}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          activePage={activePage}
          onOpenMobile={() => setMobileOpen(true)}
          onQuickTrack={handleTrackShipment}
        />

        <main className="flex-1 p-5 sm:p-6 lg:p-8">
          <div className="max-w-[1440px] mx-auto">
            <Suspense fallback={<PageSkeleton />}>{renderPage()}</Suspense>
          </div>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <LogisticsProvider>
      <AppShell />
    </LogisticsProvider>
  );
}
