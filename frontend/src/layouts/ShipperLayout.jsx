import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { Bike, LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import ShipperBottomNav from '../components/common/ShipperBottomNav';

const ShipperLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-800">
      {/* Shipper Top Header */}
      <header className="sticky top-0 z-40 bg-emerald-600 text-white shadow-md px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <Bike className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-black text-sm tracking-tight">F&B SHIPPER</h1>
              <p className="text-[10px] text-emerald-100 font-medium">{user?.FullName || 'Tài xế công nghệ'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-700/60 text-white text-[10px] font-bold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
              Đang hoạt động
            </span>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg bg-emerald-700/50 hover:bg-emerald-700 text-white transition"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-md w-full mx-auto p-4 pb-20">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <ShipperBottomNav />
    </div>
  );
};

export default ShipperLayout;
