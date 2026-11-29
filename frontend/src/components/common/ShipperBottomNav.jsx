import React from 'react';
import { NavLink } from 'react-router-dom';
import { Package, Bike, User } from 'lucide-react';

const ShipperBottomNav = () => {
  const navItems = [
    { to: '/shipper', label: 'Đơn mới nhận', icon: Package, end: true },
    { to: '/shipper/active', label: 'Đang giao', icon: Bike },
    { to: '/profile', label: 'Cá nhân', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-4 py-2 md:hidden shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-all ${
                  isActive ? 'text-emerald-600 font-bold scale-105' : 'text-gray-600 hover:text-gray-700 font-medium'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] mt-1">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default ShipperBottomNav;
