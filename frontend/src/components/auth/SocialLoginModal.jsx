import React, { useState, useEffect, useRef } from 'react';
import { X, ExternalLink, ShieldCheck, AlertCircle, ArrowRight, Settings, Copy, Check, Info } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const PROVIDER_INFO = {
  GOOGLE: {
    name: 'Google (Gmail)',
    docUrl: 'https://console.cloud.google.com/apis/credentials',
    color: '#4285F4',
    scope: 'openid email profile',
    guide: 'Trên Google Cloud Console -> Credentials -> Web client: Cần thêm chính xác Authorized Redirect URI bên dưới.',
  },
  FACEBOOK: {
    name: 'Facebook',
    docUrl: 'https://developers.facebook.com/apps',
    color: '#1877F2',
    scope: 'email, public_profile',
    guide: 'Tạo ứng dụng trên Meta for Developers, bật Facebook Login và thêm Valid OAuth Redirect URI: http://localhost:5173/auth/facebook/callback.',
  },
  ZALO: {
    name: 'Zalo',
    docUrl: 'https://developers.zalo.me/',
    color: '#0068FF',
    scope: 'PKCE Authorization Code',
    guide: 'Tạo ứng dụng trên Zalo for Developers, bật Đăng nhập và cấu hình Callback URL: http://localhost:5173/auth/zalo/callback.',
  },
};

const SocialLoginModal = ({ isOpen, onClose, provider }) => {
  const { socialLogin, setAuthSession, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [oauthConfig, setOAuthConfig] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('POPUP'); // 'POPUP' | 'REDIRECT'

  const googleBtnRef = useRef(null);

  const redirectUri = typeof window !== 'undefined' 
    ? `${window.location.origin}/auth/${provider ? provider.toLowerCase() : 'google'}/callback`
    : 'http://localhost:5173/auth/google/callback';

  useEffect(() => {
    if (isOpen) {
      const fetchConfig = async () => {
        try {
          const res = await api.get('/auth/oauth/config');
          if (res.success && res.data) {
            setOAuthConfig(res.data);
          }
        } catch (err) {
          console.warn('Could not fetch OAuth config:', err.message);
        }
      };
      fetchConfig();
    }
  }, [isOpen]);

  const providerKey = provider ? provider.toLowerCase() : 'google';
  const info = PROVIDER_INFO[provider] || PROVIDER_INFO.GOOGLE;
  const isConfigured = oauthConfig ? oauthConfig[providerKey]?.isConfigured : false;
  const clientIdOrAppId = oauthConfig ? oauthConfig[providerKey]?.clientId || oauthConfig[providerKey]?.appId : null;

  // Khởi tạo Google Identity Services (GIS) Button nếu có Client ID
  useEffect(() => {
    if (isOpen && provider === 'GOOGLE' && isConfigured && clientIdOrAppId) {
      const initGoogleGIS = () => {
        if (window.google?.accounts?.id && googleBtnRef.current) {
          try {
            window.google.accounts.id.initialize({
              client_id: clientIdOrAppId,
              callback: handleGoogleCredentialResponse,
              auto_select: false,
              cancel_on_tap_outside: true,
            });

            googleBtnRef.current.innerHTML = '';
            window.google.accounts.id.renderButton(googleBtnRef.current, {
              theme: 'outline',
              size: 'large',
              type: 'standard',
              shape: 'pill',
              text: 'continue_with',
              logo_alignment: 'left',
              width: 320,
              locale: 'vi',
            });
          } catch (e) {
            console.warn('Google GIS button render error:', e);
          }
        }
      };

      // Đợi script tải xong
      if (window.google?.accounts?.id) {
        initGoogleGIS();
      } else {
        const interval = setInterval(() => {
          if (window.google?.accounts?.id) {
            clearInterval(interval);
            initGoogleGIS();
          }
        }, 200);
        return () => clearInterval(interval);
      }
    }
  }, [isOpen, provider, isConfigured, clientIdOrAppId]);

  if (!isOpen || !provider) return null;

  // Xử lý khi Google trả về ID Token qua Google Identity Services Popup (không bị lỗi redirect_uri_mismatch!)
  const handleGoogleCredentialResponse = async (response) => {
    if (!response.credential) {
      setError('Không nhận được credential từ Google.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      // Gửi ID Token trực tiếp lên Backend để verify bằng google-auth-library
      const res = await api.post('/auth/oauth/google', {
        idToken: response.credential,
      });

      if (res.success && res.data) {
        const { token, user } = res.data;
        setAuthSession(token, user);
        onClose();
        navigate('/');
      } else {
        throw new Error(res.message || 'Xác thực Google ID Token thất bại.');
      }
    } catch (err) {
      setError(err.message || 'Đăng nhập Google không thành công.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUri = () => {
    navigator.clipboard.writeText(redirectUri);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateRandomState = () => {
    const array = new Uint8Array(16);
    window.crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
  };

  /**
   * Khởi động luồng Redirect OAuth truyền thống
   */
  const handleLaunchRedirectOAuth = async () => {
    setError('');
    setLoading(true);

    const state = generateRandomState();
    sessionStorage.setItem(`oauth_state_${providerKey}`, state);

    try {
      if (provider === 'GOOGLE') {
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientIdOrAppId}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&response_type=code&scope=openid%20email%20profile&access_type=offline&prompt=consent&state=${state}`;
        window.location.href = authUrl;
      } else if (provider === 'FACEBOOK') {
        const authUrl = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${clientIdOrAppId}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&scope=email,public_profile&state=${state}`;
        window.location.href = authUrl;
      } else if (provider === 'ZALO') {
        const res = await api.get(`/auth/oauth/zalo/prepare?redirect_uri=${encodeURIComponent(redirectUri)}`);
        if (res.success && res.data) {
          sessionStorage.setItem('zalo_code_verifier', res.data.codeVerifier);
          sessionStorage.setItem(`oauth_state_zalo`, res.data.state);
          window.location.href = res.data.authUrl;
        } else {
          throw new Error('Không thể khởi tạo tham số Zalo PKCE.');
        }
      }
    } catch (err) {
      setError(err.message || 'Không thể mở trang đăng nhập của nhà cung cấp.');
      setLoading(false);
    }
  };

  /**
   * Chế độ Kiểm thử Nhanh (Dành cho Giảng viên / Hội đồng khi chưa gắn Production Key)
   */
  const handleSimulatorLogin = async (preset) => {
    setError('');
    setLoading(true);
    try {
      await socialLogin({
        provider,
        email: preset.email,
        fullName: preset.fullName,
        avatarUrl: preset.avatarUrl,
        providerId: `${provider.toLowerCase()}_${Date.now()}`,
      });
      onClose();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {provider === 'GOOGLE' && (
              <svg className="w-6 h-6" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
              </svg>
            )}
            {provider === 'FACEBOOK' && (
              <div className="w-6 h-6 rounded-full bg-[#1877F2] flex items-center justify-center text-white font-bold text-sm">
                f
              </div>
            )}
            {provider === 'ZALO' && (
              <div className="w-6 h-6 rounded-lg bg-[#0068FF] flex items-center justify-center text-white font-extrabold text-[10px]">
                Zalo
              </div>
            )}
            <div>
              <h3 className="font-extrabold text-sm text-gray-900">Đăng nhập {info.name}</h3>
              <p className="text-[11px] text-gray-500">Chuẩn bảo mật OAuth 2.0 / OpenID Connect</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Trường hợp 1: Đã cấu hình Client ID trong .env */}
          {isConfigured ? (
            <div className="space-y-4">
              {/* Với Google: Cung cấp nút One-Tap / Popup chính thức KHÔNG BAO GIỜ bị lỗi redirect_uri_mismatch */}
              {provider === 'GOOGLE' ? (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50/80 border border-blue-200/80 rounded-2xl text-xs space-y-1">
                    <p className="font-bold text-blue-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-blue-600" />
                      <span>Cách 1: Đăng nhập nhanh qua Google Popup (Khuyên dùng)</span>
                    </p>
                    <p className="text-gray-600 text-[11px]">
                      Bấm nút bên dưới để chọn tài khoản Google của bạn ngay trên popup bảo mật:
                    </p>
                  </div>

                  {/* Vùng gắn nút Google Identity Services */}
                  <div className="flex justify-center py-1">
                    <div ref={googleBtnRef} className="min-h-[44px] flex items-center justify-center"></div>
                  </div>

                  {/* Hướng dẫn khắc phục lỗi 400 redirect_uri_mismatch nếu dùng luồng Redirect */}
                  <div className="pt-2 border-t border-gray-100 space-y-2">
                    <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-xs space-y-2">
                      <div className="flex items-center gap-1 text-amber-900 font-bold">
                        <Info className="w-4 h-4 text-amber-600" />
                        <span>Khắc phục lỗi 400 redirect_uri_mismatch:</span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">
                        Mở Google Cloud Console ➔ <strong>Credentials</strong> ➔ Chọn Web Client ID của bạn ➔ Mục <strong>Authorized redirect URIs</strong> (URI chuyển hướng được phép), hãy dán chính xác URI sau:
                      </p>
                      <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-amber-200 font-mono text-[11px] text-gray-800 break-all">
                        <span>{redirectUri}</span>
                        <button
                          type="button"
                          onClick={handleCopyUri}
                          className="ml-2 px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg font-sans font-bold text-[10px] flex items-center gap-1 shrink-0 transition"
                        >
                          {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleLaunchRedirectOAuth}
                      className="w-full py-2.5 px-3 rounded-xl border border-gray-200 hover:border-orange-500 hover:bg-orange-50 text-gray-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
                    >
                      <span>Hoặc mở luồng Redirect trang Google</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Với Facebook & Zalo */
                <div className="space-y-4">
                  <div className="p-3.5 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Cổng OAuth chính thức đã sẵn sàng</span>
                    </div>
                    <p className="text-gray-600 text-[11px]">
                      Hệ thống sẽ chuyển hướng bạn tới trang đăng nhập của <strong>{info.name}</strong> để cấp quyền.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleLaunchRedirectOAuth}
                    className="w-full py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md shadow-orange-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {loading ? 'Đang kết nối...' : `Chuyển tới trang đăng nhập ${info.name}`}
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Trường hợp 2: Chưa điền Client Secret / App Secret trong .env */
            <div className="space-y-4">
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-2">
                <div className="flex items-center gap-1.5 text-amber-900 font-bold">
                  <Settings className="w-4 h-4 text-amber-700" />
                  <span>Chưa cấu hình Client Secret trong file backend/.env</span>
                </div>
                <p className="text-gray-600 text-[11px] leading-relaxed">
                  {info.guide}
                </p>
                <a
                  href={info.docUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:underline pt-1"
                >
                  <span>Mở trang đăng ký {info.name} for Developers</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Chế độ mô phỏng cho Hội đồng / Giảng viên kiểm thử ngay */}
              <div className="pt-2 border-t border-gray-100 space-y-2">
                <p className="text-xs font-bold text-gray-800 flex items-center justify-between">
                  <span>⚡ Kiểm thử nhanh luồng khách hàng:</span>
                </p>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      handleSimulatorLogin({
                        fullName: `Khách hàng ${info.name}`,
                        email: `customer.${providerKey}@social.fnb.local`,
                        avatarUrl: `https://ui-avatars.com/api/?name=${provider}&background=random`,
                      })
                    }
                    className="w-full flex items-center justify-between p-2.5 rounded-xl border border-gray-200 hover:border-orange-400 hover:bg-orange-50/50 transition text-left group"
                  >
                    <div>
                      <p className="text-xs font-bold text-gray-800 group-hover:text-orange-600">
                        Đăng nhập thử nghiệm bằng {info.name}
                      </p>
                      <p className="text-[10px] text-gray-500">Tự động tạo tài khoản Customer & liên kết DB</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-orange-600 transition" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Note */}
          <div className="pt-2 text-center text-[10px] text-gray-400 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Xác minh chữ ký số Google ID Token trực tiếp tại Backend</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SocialLoginModal;
