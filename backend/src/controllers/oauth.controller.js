/**
 * oauth.controller.js
 * Bộ điều khiển tiếp nhận và xác minh các luồng OAuth 2.0 từ Google, Facebook, Zalo
 */

const oauthService = require('../services/oauth.service');

class OAuthController {
    /**
     * [GET /api/auth/oauth/config]
     * Trả về các Public Client ID / App ID an toàn cho Frontend để khởi tạo SDK / OAuth redirect
     * Tuyệt đối không bao gồm Client Secret hay App Secret!
     */
    async getConfig(req, res) {
        res.status(200).json({
            success: true,
            data: {
                google: {
                    clientId: (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here') 
                        ? process.env.GOOGLE_CLIENT_ID 
                        : null,
                    isConfigured: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here'),
                },
                facebook: {
                    appId: (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_ID !== 'your_facebook_app_id_here') 
                        ? process.env.FACEBOOK_APP_ID 
                        : null,
                    isConfigured: !!(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_ID !== 'your_facebook_app_id_here'),
                },
                zalo: {
                    appId: (process.env.ZALO_APP_ID && process.env.ZALO_APP_ID !== 'your_zalo_app_id_here') 
                        ? process.env.ZALO_APP_ID 
                        : null,
                    isConfigured: !!(process.env.ZALO_APP_ID && process.env.ZALO_APP_ID !== 'your_zalo_app_id_here'),
                },
            },
        });
    }

    /**
     * [GET /api/auth/oauth/zalo/prepare]
     * Sinh cặp mã PKCE (code_verifier và code_challenge) cùng state ngẫu nhiên cho luồng Zalo OAuth
     */
    async prepareZaloAuth(req, res) {
        const pkce = oauthService.generatePKCE();
        const appId = process.env.ZALO_APP_ID;
        const redirectUri = req.query.redirect_uri || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/zalo/callback`;
        
        const authUrl = `https://oauth.zaloapp.com/v4/permission?app_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&code_challenge=${pkce.codeChallenge}&state=${pkce.state}`;

        res.status(200).json({
            success: true,
            data: {
                authUrl,
                state: pkce.state,
                codeVerifier: pkce.codeVerifier,
            },
        });
    }

    /**
     * [POST /api/auth/oauth/google]
     * Nhận ID Token từ Google Identity Services hoặc Authorization Code để xác minh
     */
    async loginWithGoogle(req, res) {
        try {
            const { idToken, code, redirectUri, accessToken } = req.body;

            let verifiedProfile;
            if (idToken) {
                // Xác thực trực tiếp ID Token chữ ký số của Google
                verifiedProfile = await oauthService.verifyGoogleIdToken(idToken);
            } else if (accessToken) {
                // Xác thực trực tiếp Access Token qua Google UserInfo API
                verifiedProfile = await oauthService.verifyGoogleAccessToken(accessToken);
            } else if (code) {
                // Đổi authorization code lấy token và profile
                verifiedProfile = await oauthService.exchangeGoogleAuthCode({ 
                    code, 
                    redirectUri: redirectUri || 'postmessage' 
                });
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu idToken, accessToken hoặc authorization code từ Google.',
                });
            }

            const result = await oauthService.findOrCreateSocialUser(verifiedProfile);
            res.status(200).json({
                success: true,
                data: result,
                message: 'Đăng nhập Google thành công.',
            });
        } catch (err) {
            console.error('[Google OAuth Error]:', err.message);
            res.status(400).json({
                success: false,
                message: err.message || 'Xác thực Google OAuth thất bại.',
            });
        }
    }

    /**
     * [GET /api/auth/google/callback]
     * Hỗ trợ trường hợp cấu hình Redirect URI trực tiếp trỏ về Backend API
     */
    async handleGoogleServerCallback(req, res) {
        try {
            const { code, error } = req.query;
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

            if (error || !code) {
                return res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error || 'Từ chối xác thực Google')}`);
            }

            const redirectUri = `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
            const verifiedProfile = await oauthService.exchangeGoogleAuthCode({ code, redirectUri });
            const result = await oauthService.findOrCreateSocialUser(verifiedProfile);

            res.redirect(`${frontendUrl}/auth/google/callback?token=${encodeURIComponent(result.token)}&user=${encodeURIComponent(JSON.stringify(result.user))}`);
        } catch (err) {
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
            res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(err.message || 'Lỗi xác thực Google')}`);
        }
    }

    /**
     * [POST /api/auth/oauth/facebook]
     * Nhận Access Token hoặc Authorization Code của Facebook để xác minh qua Graph API Debug Token
     */
    async loginWithFacebook(req, res) {
        try {
            const { accessToken, code, redirectUri } = req.body;

            let verifiedProfile;
            if (accessToken) {
                verifiedProfile = await oauthService.verifyFacebookAccessToken(accessToken);
            } else if (code) {
                verifiedProfile = await oauthService.exchangeFacebookAuthCode({ code, redirectUri });
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu accessToken hoặc authorization code từ Facebook.',
                });
            }

            const result = await oauthService.findOrCreateSocialUser(verifiedProfile);
            res.status(200).json({
                success: true,
                data: result,
                message: 'Đăng nhập Facebook thành công.',
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message || 'Xác thực Facebook OAuth thất bại.',
            });
        }
    }

    /**
     * [POST /api/auth/oauth/zalo]
     * Nhận Authorization Code cùng PKCE code_verifier để đổi token và lấy thông tin người dùng từ Zalo
     */
    async loginWithZalo(req, res) {
        try {
            const { code, codeVerifier } = req.body;

            if (!code || !codeVerifier) {
                return res.status(400).json({
                    success: false,
                    message: 'Thiếu code hoặc codeVerifier từ Zalo OAuth PKCE.',
                });
            }

            const verifiedProfile = await oauthService.exchangeZaloAuthCode({ code, codeVerifier });
            const result = await oauthService.findOrCreateSocialUser(verifiedProfile);

            res.status(200).json({
                success: true,
                data: result,
                message: 'Đăng nhập Zalo thành công.',
            });
        } catch (err) {
            res.status(400).json({
                success: false,
                message: err.message || 'Xác thực Zalo OAuth thất bại.',
            });
        }
    }
}

module.exports = new OAuthController();
