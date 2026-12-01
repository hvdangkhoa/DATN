import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, MapPin, User, LogOut, ChevronDown, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import api from '../../services/api';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { totalQuantity, selectedBranch, setSelectedBranch } = useCart();
  const [branches, setBranches] = useState([]);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const res = await api.get('/branches');
        if (res.success && res.data) {
          setBranches(res.data);
          if (!selectedBranch && res.data.length > 0) {
            setSelectedBranch(res.data[0]);
          }
        }
      } catch (err) {
        console.warn('Could not load branches:', err.message);
      }
    };
    loadBranches();
  }, []);

  const handleSelectBranch = (branch) => {
    setSelectedBranch(branch);
    setShowBranchModal(false);
  };

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-xs">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo & Brand */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-md shadow-orange-500/20 group-hover:scale-105 transition-transform">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
              F&B CHAIN
            </span>
            <span className="text-[10px] text-gray-500 -mt-1 font-medium tracking-wide">
              Món ngon & Giao nhanh
            </span>
          </div>
        </Link>

        {/* Branch Selector Pill */}
        <div className="relative">
          <button
            onClick={() => setShowBranchModal(!showBranchModal)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 text-orange-900 border border-orange-200/60 text-xs font-semibold transition"
          >
            <MapPin className="w-3.5 h-3.5 text-orange-600" />
            <span className="max-w-[140px] sm:max-w-[200px] truncate">
              {selectedBranch?.BranchName || 'Chọn chi nhánh'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-orange-600 opacity-70" />
          </button>

          {showBranchModal && (
            <div className="absolute left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3 py-1.5 border-b border-gray-100">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Chọn chi nhánh gần bạn</p>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {branches.map((b) => (
                  <button
                    key={b.BranchId}
                    onClick={() => handleSelectBranch(b)}
                    className={`w-full text-left px-3 py-2.5 text-xs flex flex-col gap-0.5 hover:bg-orange-50/80 transition ${
                      selectedBranch?.BranchId === b.BranchId ? 'bg-orange-50 text-orange-600 font-bold' : 'text-gray-700'
                    }`}
                  >
                    <span className="font-medium text-sm">{b.BranchName}</span>
                    <span className="text-gray-600 text-[11px] truncate">{b.Address}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Actions: Cart & User */}
        <div className="flex items-center gap-2">
          {/* Cart Icon (Desktop & Mobile) */}
          <Link
            to="/cart"
            className="relative p-2 rounded-xl text-gray-700 hover:text-orange-600 hover:bg-orange-50 transition"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="w-6 h-6" />
            {totalQuantity > 0 && (
              <span className="absolute -top-1 -right-1 bg-gradient-to-r from-red-500 to-orange-500 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md animate-bounce">
                {totalQuantity}
              </span>
            )}
          </Link>

          {/* User Profile / Auth */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 transition"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center font-bold text-sm shadow-sm overflow-hidden shrink-0 border border-orange-200">
                  {user.AvatarUrl ? (
                    <img 
                      src={user.AvatarUrl} 
                      alt={user.FullName || 'Avatar'} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  ) : (
                    user.FullName ? user.FullName.charAt(0).toUpperCase() : 'U'
                  )}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-bold text-gray-800 line-clamp-1">{user.FullName}</span>
                  <span className="text-[10px] text-orange-600 font-medium">{user.RoleName || user.RoleCode}</span>
                </div>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-800">{user.FullName}</p>
                    <p className="text-[11px] text-gray-600 truncate">{user.Email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] font-semibold">
                      {user.RoleCode}
                    </span>
                  </div>

                  {user.RoleCode === 'ADMIN' && (
                    <Link
                      to="/admin"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                    >
                      Bảng điều khiển Quản trị
                    </Link>
                  )}
                  {user.RoleCode === 'BRANCH_MANAGER' && (
                    <Link
                      to="/manager"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                    >
                      Quản lý chi nhánh
                    </Link>
                  )}
                  {user.RoleCode === 'STAFF' && (
                    <Link
                      to="/staff"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                    >
                      Màn hình xử lý đơn
                    </Link>
                  )}
                  {user.RoleCode === 'SHIPPER' && (
                    <Link
                      to="/shipper"
                      onClick={() => setShowUserMenu(false)}
                      className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                    >
                      Giao diện Tài xế
                    </Link>
                  )}

                  <Link
                    to="/profile"
                    onClick={() => setShowUserMenu(false)}
                    className="block px-4 py-2 text-xs font-medium text-gray-700 hover:bg-orange-50 hover:text-orange-600"
                  >
                    Hồ sơ & Sở thích
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm shadow-orange-600/30 transition"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
