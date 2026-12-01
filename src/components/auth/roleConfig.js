import { Store, PackageCheck, Truck } from 'lucide-react';

export const ROLES = [
  {
    id: 'seller',
    portalLabel: 'SELLER PORTAL',
    title: 'Seller Login',
    description: 'Manage products, orders, inventory and deliveries.',
    loginSubtitle: 'Sign in to manage your product catalog, warehouse stock, and order fulfillment.',
    loginImage: '/images/seller-login.jpg',
    heroHeading: 'Streamline Your Fulfillment.',
    heroDescription:
      'Manage product catalogs, real-time warehouse stock reservations, and outbound deliveries from one unified seller workspace.',
    icon: Store,
    badgeBg: 'bg-[#FF9B55]/15 text-[#C2590A] border-[#FF9B55]/35',
    iconBg: 'bg-[#FF9B55]/15 text-[#D96B18]',
    hoverRing: 'hover:border-[#FF9B55] hover:shadow-[#FF9B55]/15',
    ctaColor: 'text-[#D96B18]',
  },
  {
    id: 'customer',
    portalLabel: 'CUSTOMER PORTAL',
    title: 'Customer Login',
    description: 'Explore products, manage orders and track deliveries.',
    loginSubtitle: 'Sign in to browse products, place orders, and track live delivery ETAs.',
    loginImage: '/images/customer-login.jpg',
    heroHeading: 'Every Delivery, Tracked.',
    heroDescription:
      'Browse verified industrial suppliers, place orders in seconds, and follow every shipment checkpoint right to your doorstep.',
    icon: PackageCheck,
    badgeBg: 'bg-[#12B8A6]/15 text-[#0D8A7C] border-[#12B8A6]/35',
    iconBg: 'bg-[#12B8A6]/15 text-[#0D8A7C]',
    hoverRing: 'hover:border-[#12B8A6] hover:shadow-[#12B8A6]/15',
    ctaColor: 'text-[#0D8A7C]',
  },
  {
    id: 'admin',
    portalLabel: 'LOGISTICS ADMIN',
    title: 'Logistics Admin Login',
    description: 'Manage shipments, fleet, dispatch and transportation.',
    loginSubtitle: 'Sign in to oversee fleet dispatch, warehouses, tracking, and operations.',
    loginImage: '/images/logistics-hero.jpg',
    heroHeading: 'Command the Network.',
    heroDescription:
      'Coordinate road, rail, and air fleets, regional warehouses, dispatch assignments, and live exception handling across your network.',
    icon: Truck,
    badgeBg: 'bg-[#E9F0FF] text-[#2457E6] border-[#2457E6]/30',
    iconBg: 'bg-[#E9F0FF] text-[#2457E6]',
    hoverRing: 'hover:border-[#2457E6] hover:shadow-[#2457E6]/15',
    ctaColor: 'text-[#2457E6]',
  },
];

export function getRoleConfig(roleId) {
  return ROLES.find((r) => r.id === roleId) || null;
}
