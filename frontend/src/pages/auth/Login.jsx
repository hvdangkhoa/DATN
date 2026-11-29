import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck, User, Bike, Store, ChefHat } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const DEMO_ACCOUNTS = [
  {
    role: 'ADMIN',
    title: '👑 Quản trị viên (Admin)',
    email: 'admin@fnb.local',
    desc: 'Xem báo cáo doanh thu & toàn chuỗi',
    color: 'from-purple-600 to-indigo-600',
    borderColor: 'border-purple-200',
    textColor: 'text-purple-700',
  },
  {
    role: 'BRANCH_MANAGER',
    title: '🏬 Quản lý chi nhánh',
    email: 'manager.cn1@fnb.local',
    desc: 'Quản lý thực đơn & bật/tắt món CN1',
    color: 'from-blue-600 to-cyan-600',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-700',
  },
  {
    role: 'STAFF',
    title: '🍳 Nhân viên quầy/bếp',
    email: 'staff1.cn1@fnb.local',
    desc: 'Nhận đơn, chuẩn bị món & đóng gói',
    color: 'from-amber-600 to-yellow-600',
    borderColor: 'border-amber-200',
    textColor: 'text-amber-700',
  },
  {
    role: 'SHIPPER',
    title: '🛵 Nhân viên giao hàng',
    email: 'shipper1@fnb.local',
    desc: 'Nhận đơn giao, cập nhật tiến trình',
    color: 'from-emerald-600 to-teal-600',
    borderColor: 'border-emerald-200',
    textColor: 'text-emerald-700',
  },
  {
    role: 'CUSTOMER',
    title: '🛍️ Khách hàng',
    email: 'customer1@fnb.local',
    desc: 'Đặt món, theo dõi đơn, cá nhân hóa',
    color: 'from-orange-600 to-amber-600',
    borderColor: 'border-orange-200',
    textColor: 'text-orange-700',
  },
];

const DEFAULT_PASSWORD = 'Fnb@2026';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRedirect = (roleCode) => {
    switch (roleCode) {
      case 'ADMIN':
        navigate('/admin');
        break;
      case 'BRANCH_MANAGER':
        navigate('/manager');
        break;
      case 'STAFF':
        navigate('/staff');
        break;
      case 'SHIPPER':
        navigate('/shipper');
        break;
      case 'CUSTOMER':
      default:
        navigate('/');
        break;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      handleRedirect(user.RoleCode);
    } catch (err) {
      setError(err.message || 'Email hoặc mật khẩu không chính xác');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickLogin = async (acc) => {
    setEmail(acc.email);
    setPassword(DEFAULT_PASSWORD);
    setError('');
    setSubmitting(true);
    try {
      const user = await login(acc.email, DEFAULT_PASSWORD);
      handleRedirect(user.RoleCode);
    } catch (err) {
      setError(err.message || 'Lỗi đăng nhập nhanh');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 items-center justify-center text-white shadow-lg shadow-orange-500/30">
            <UtensilsCrossed className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">F&B CHAIN SYSTEM</h1>
          <p className="text-xs text-gray-600 font-medium">Hệ thống quản lý chuỗi nhà hàng & Giao thức ăn</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Email đăng nhập</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@fnb.local"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-sm shadow-md shadow-orange-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {submitting ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <span>Đăng nhập hệ thống</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Demo Fast Login Buttons (For Grading / Evaluation) */}
        <div className="pt-2 border-t border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              ⚡ Đăng nhập nhanh (Dành cho kiểm thử):
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                disabled={submitting}
                onClick={() => handleQuickLogin(acc)}
                className="w-full flex items-center justify-between p-2.5 rounded-xl border border-gray-100 hover:border-orange-300 hover:bg-orange-50/50 transition group text-left"
              >
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-gray-800 group-hover:text-orange-600 transition">
                    {acc.title}
                  </span>
                  <span className="text-[11px] text-gray-600">{acc.desc}</span>
                </div>
                <span className="text-[10px] font-semibold px-2 py-1 bg-gray-100 group-hover:bg-orange-100 group-hover:text-orange-700 rounded-lg text-gray-600 transition">
                  Chọn
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Register Link */}
        <div className="text-center pt-2">
          <p className="text-xs text-gray-600">
            Chưa có tài khoản khách hàng?{' '}
            <Link to="/register" className="font-bold text-orange-600 hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
