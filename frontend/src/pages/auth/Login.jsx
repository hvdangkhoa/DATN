import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck, User, Bike, Store, ChefHat } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useGoogleAuth } from '../../hooks/useGoogleAuth';
import SocialLoginModal from '../../components/auth/SocialLoginModal';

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
  const [socialModalProvider, setSocialModalProvider] = useState(null);
  const { login } = useAuth();
  const { triggerGoogleLogin, googleLoading, googleError } = useGoogleAuth();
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

        {(error || googleError) && (
          <div className="flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error || googleError}</span>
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

        {/* Đăng nhập nhanh qua Mạng xã hội (Google / Gmail, Facebook, Zalo) */}
        <div className="space-y-3">
          <div className="relative flex items-center justify-center">
            <div className="border-t border-gray-200 w-full"></div>
            <span className="bg-white px-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider shrink-0">
              Hoặc đăng nhập nhanh bằng
            </span>
            <div className="border-t border-gray-200 w-full"></div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {/* Google / Gmail Button - Bấm trực tiếp mở Popup chọn tài khoản Google */}
            <button
              type="button"
              onClick={triggerGoogleLogin}
              disabled={googleLoading || submitting}
              className="flex items-center justify-center gap-2 py-2.5 px-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 shadow-xs hover:border-red-300 transition group disabled:opacity-50"
              title="Đăng nhập trực tiếp bằng tài khoản Gmail của Google"
            >
              {googleLoading ? (
                <span className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
              )}
              <span>{googleLoading ? 'Đang mở...' : 'Google'}</span>
            </button>

            {/* Facebook Button */}
            <button
              type="button"
              onClick={() => setSocialModalProvider('FACEBOOK')}
              className="flex items-center justify-center gap-2 py-2.5 px-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 shadow-xs hover:border-blue-300 transition group"
              title="Đăng nhập bằng tài khoản Facebook"
            >
              <div className="w-4 h-4 rounded-full bg-[#1877F2] flex items-center justify-center text-white text-[11px] font-bold">
                f
              </div>
              <span>Facebook</span>
            </button>

            {/* Zalo Button */}
            <button
              type="button"
              onClick={() => setSocialModalProvider('ZALO')}
              className="flex items-center justify-center gap-2 py-2.5 px-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 shadow-xs hover:border-blue-400 transition group"
              title="Đăng nhập bằng tài khoản Zalo"
            >
              <div className="w-4 h-4 rounded bg-[#0068FF] flex items-center justify-center text-white text-[9px] font-extrabold">
                Z
              </div>
              <span>Zalo</span>
            </button>
          </div>
        </div>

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

      {/* Social Login Interactive Dialog */}
      <SocialLoginModal
        isOpen={!!socialModalProvider}
        provider={socialModalProvider}
        onClose={() => setSocialModalProvider(null)}
      />
    </div>
  );
};

export default Login;
