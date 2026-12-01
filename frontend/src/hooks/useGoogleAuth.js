import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export const useGoogleAuth = () => {
  const [googleClientId, setGoogleClientId] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const { setAuthSession } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const fetchConfig = async () => {
      try {
        const res = await api.get('/auth/oauth/config');
        if (isMounted && res.success && res.data?.google?.clientId) {
          setGoogleClientId(res.data.google.clientId);
        }
      } catch (err) {
        console.warn('Could not fetch OAuth config:', err.message);
      }
    };
    fetchConfig();
    return () => {
      isMounted = false;
    };
  }, []);

  // Khởi tạo Google One-Tap tự động gợi ý nếu người dùng đã đăng nhập Google trên trình duyệt
  useEffect(() => {
    const clientId = googleClientId || '971521397835-0rh7ot3s19520vl2k1pp9ihvmcjfk06b.apps.googleusercontent.com';

    if (typeof window === 'undefined' || !window.google?.accounts?.id) {
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (credentialResponse) => {
          if (credentialResponse.credential) {
            setGoogleLoading(true);
            try {
              const res = await api.post('/auth/oauth/google', {
                idToken: credentialResponse.credential,
              });
              if (res.success && res.data) {
                setAuthSession(res.data.token, res.data.user);
                navigate('/');
              } else {
                setGoogleError(res.message || 'Đăng nhập Google thất bại.');
              }
            } catch (err) {
              setGoogleError(err.message || 'Lỗi kết nối xác thực Google.');
            } finally {
              setGoogleLoading(false);
            }
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      // Kích hoạt One-Tap prompt
      window.google.accounts.id.prompt();
    } catch (e) {
      console.warn('Google One Tap init error:', e);
    }
  }, [googleClientId, navigate, setAuthSession]);

  /**
   * Kích hoạt mở Popup chọn tài khoản Google ngay lập tức khi bấm nút
   */
  const triggerGoogleLogin = () => {
    setGoogleError('');

    const clientId = googleClientId || '971521397835-0rh7ot3s19520vl2k1pp9ihvmcjfk06b.apps.googleusercontent.com';

    if (!window.google?.accounts?.oauth2) {
      setGoogleError('Thư viện Google Identity chưa tải xong hoặc bị chặn bởi trình duyệt. Vui lòng thử lại sau vài giây.');
      return;
    }

    setGoogleLoading(true);

    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            setGoogleLoading(false);
            if (tokenResponse.error !== 'popup_closed_by_user') {
              setGoogleError(`Đăng nhập Google bị hủy: ${tokenResponse.error}`);
            }
            return;
          }

          try {
            // Gửi Access Token lên Backend để xác thực qua Google UserInfo API và lưu vào SQL Server
            const res = await api.post('/auth/oauth/google', {
              accessToken: tokenResponse.access_token,
            });

            if (res.success && res.data) {
              const { token, user } = res.data;
              setAuthSession(token, user);
              navigate('/');
            } else {
              setGoogleError(res.message || 'Đăng nhập Google không thành công.');
            }
          } catch (err) {
            console.error('Lỗi xác thực Google:', err);
            setGoogleError(err.message || 'Không thể xác thực tài khoản Google với máy chủ.');
          } finally {
            setGoogleLoading(false);
          }
        },
      });

      // Mở Popup bảng chọn tài khoản Google (Account Chooser) ngay lập tức
      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      console.error('Google Token Client error:', err);
      setGoogleLoading(false);
      setGoogleError('Không thể mở popup Google. Vui lòng cho phép popup trong trình duyệt.');
    }
  };

  return {
    triggerGoogleLogin,
    googleLoading,
    googleError,
    googleClientId,
  };
};
