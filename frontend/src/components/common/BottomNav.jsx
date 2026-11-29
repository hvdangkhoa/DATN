import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Utensils, ShoppingBag, ClipboardList, User } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';

const BottomNav = () => {
  const { totalQuantity } = useCart();

  const navItems = [
    { to: '/', label: 'Trang chủ', icon: Home, end: true },
    { to: '/menu', label: 'Thực đơn', icon: Utensils },
    { to: '/cart', label: 'Giỏ hàng', icon: ShoppingBag, badge: totalQuantity },
    { to: '/orders', label: 'Đơn hàng', icon: ClipboardList },
    { to: '/profile', label: 'Cá nhân', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-2 py-1.5 md:hidden shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 py-1 rounded-xl relative transition-all duration-150 ${
                  isActive ? 'text-orange-600 font-bold scale-105' : 'text-gray-600 hover:text-gray-700 font-medium'
                }`
              }
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full ring-2 ring-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
