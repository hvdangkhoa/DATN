import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, useParams, Link } from 'react-router-dom';
import { ShieldCheck, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const PROVIDER_NAMES = {
  google: 'Google',
  facebook: 'Facebook',
  zalo: 'Zalo',
};

const OAuthCallback = () => {
  const { provider } = useParams(); // 'google', 'facebook', 'zalo'
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuthSession, refreshProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusText, setStatusText] = useState('Đang kết nối và xác minh với máy chủ bảo mật...');

  useEffect(() => {
    const processOAuthCallback = async () => {
      const directToken = searchParams.get('token');
      const userParam = searchParams.get('user');

      // Nếu Backend redirect về kèm token đã xác thực
      if (directToken) {
        let parsedUser = null;
        if (userParam) {
          try {
            parsedUser = JSON.parse(decodeURIComponent(userParam));
          } catch (e) {
            // ignore JSON parse
          }
        }
        setAuthSession(directToken, parsedUser);
        if (!parsedUser) {
          await refreshProfile(directToken);
        }
        setStatusText('Xác thực thành công! Đang chuyển hướng...');
        setTimeout(() => {
          navigate('/');
        }, 500);
        return;
      }

      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const errorParam = searchParams.get('error');
      const errorDesc = searchParams.get('error_description');

      if (errorParam) {
        setError(`Nhà cung cấp từ chối xác thực: ${errorDesc || errorParam}`);
        setLoading(false);
        return;
      }

      if (!code) {
        setError('Không nhận được mã xác thực (Authorization Code) từ nhà cung cấp.');
        setLoading(false);
        return;
      }

      // Xác minh tham số CSRF State
      const savedState = sessionStorage.getItem(`oauth_state_${provider}`);
      if (savedState && state && savedState !== state) {
        setError('Cảnh báo bảo mật: Tham số state không khớp (nghi vấn tấn công CSRF). Giao dịch bị hủy.');
        setLoading(false);
        return;
      }

      const redirectUri = window.location.origin + window.location.pathname;

      try {
        let endpoint = '';
        let payload = {};

        if (provider === 'google') {
          setStatusText('Đang xác minh chữ ký số Google OAuth 2.0...');
          endpoint = '/auth/oauth/google';
          payload = { code, redirectUri };
        } else if (provider === 'facebook') {
          setStatusText('Đang kiểm tra Facebook Access Token qua Graph API...');
          endpoint = '/auth/oauth/facebook';
          payload = { code, redirectUri };
        } else if (provider === 'zalo') {
          setStatusText('Đang đổi mã PKCE với Zalo Social API...');
          const codeVerifier = sessionStorage.getItem('zalo_code_verifier');
          endpoint = '/auth/oauth/zalo';
          payload = { code, codeVerifier };
        } else {
          throw new Error(`Nhà cung cấp OAuth không được hỗ trợ: ${provider}`);
        }

        // Gọi Backend để xác minh phía máy chủ (Server-side Verification)
        const res = await api.post(endpoint, payload);

        if (res.success && res.data) {
          const { token, user } = res.data;
          setAuthSession(token, user);

          // Dọn dẹp session
          sessionStorage.removeItem(`oauth_state_${provider}`);
          sessionStorage.removeItem('zalo_code_verifier');

          setStatusText('Xác thực thành công! Đang chuyển hướng...');
          setTimeout(() => {
            navigate('/');
          }, 500);
        } else {
          throw new Error(res.message || 'Xác thực OAuth thất bại.');
        }
      } catch (err) {
        console.error('OAuth Callback Error:', err);
        setError(err.message || 'Có lỗi xảy ra trong quá trình xác thực với máy chủ.');
      } finally {
        setLoading(false);
      }
    };

    processOAuthCallback();
  }, [provider, searchParams, navigate, refreshProfile]);

  const providerName = PROVIDER_NAMES[provider] || provider?.toUpperCase() || 'OAuth';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8 text-center space-y-6">
        {loading ? (
          <div className="py-8 space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto shadow-md">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">
                Đang xác minh với {providerName}
              </h2>
              <p className="text-xs text-gray-500 mt-1">{statusText}</p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Giao thức OAuth 2.0 / OpenID Connect an toàn</span>
            </div>
          </div>
        ) : error ? (
          <div className="py-4 space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-red-50 text-red-600 flex items-center justify-center mx-auto shadow-md">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-red-700">Xác thực không thành công</h2>
              <p className="text-xs text-gray-600 mt-2 bg-red-50/50 p-3 rounded-2xl border border-red-100 text-left">
                {error}
              </p>
            </div>

            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-bold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại trang Đăng nhập</span>
            </Link>
          </div>
        ) : (
          <div className="py-8 space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h2 className="text-base font-extrabold text-emerald-700">Xác thực thành công!</h2>
            <p className="text-xs text-gray-500">{statusText}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OAuthCallback;
