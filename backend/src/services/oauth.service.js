/**
 * oauth.service.js
 * Dịch vụ xác thực OAuth 2.0 / OpenID Connect chuẩn quốc tế cho Google, Facebook và Zalo
 * 
 * Tài liệu tham khảo chính thức:
 * - Google Identity Services: https://developers.google.com/identity/gsi/web/guides/overview
 * - Facebook Login / Graph API v21.0: https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow
 * - Zalo Social API / PKCE: https://developers.zalo.me/docs/social-api/tai-lieu/dang-nhap-post-6428
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { getPool, sql } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'fnb_super_secret_jwt_key_2026_graduation_project';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

class OAuthService {
    /**
     * Tạo cặp PKCE (code_verifier và code_challenge) cho chuẩn OAuth 2.0 PKCE (dùng cho Zalo)
     */
    generatePKCE() {
        const codeVerifier = crypto.randomBytes(32).toString('base64url');
        const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
        const state = crypto.randomBytes(16).toString('hex');
        return { codeVerifier, codeChallenge, state };
    }

    /**
     * 1. GOOGLE: Xác minh ID Token (Google Identity Services / OpenID Connect)
     * Xác minh chữ ký số, Client ID (aud), thời hạn (exp), nhà phát hành (iss) bằng google-auth-library
     */
    async verifyGoogleIdToken(idToken) {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId || clientId === 'your_google_client_id_here') {
            throw new Error('Chưa cấu hình GOOGLE_CLIENT_ID trong file .env');
        }

        const client = new OAuth2Client(clientId);
        const ticket = await client.verifyIdToken({
            idToken,
            audience: clientId,
        });

        const payload = ticket.getPayload();
        if (!payload) {
            throw new Error('ID Token từ Google không hợp lệ hoặc đã hết hạn.');
        }

        if (!payload.email_verified) {
            throw new Error('Email Google này chưa được xác minh bởi Google.');
        }

        return {
            provider: 'GOOGLE',
            providerId: payload.sub, // Định danh duy nhất toàn cầu của Google
            email: payload.email.toLowerCase(),
            fullName: payload.name || payload.email.split('@')[0],
            avatarUrl: payload.picture || null,
        };
    }

    /**
     * 1B. GOOGLE: Đổi Authorization Code lấy thông tin người dùng
     */
    async exchangeGoogleAuthCode({ code, redirectUri }) {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        if (!clientId || !clientSecret || clientId === 'your_google_client_id_here') {
            throw new Error('Chưa cấu hình GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trong file .env');
        }

        const client = new OAuth2Client(clientId, clientSecret, redirectUri);
        const { tokens } = await client.getToken(code);

        if (tokens.id_token) {
            return this.verifyGoogleIdToken(tokens.id_token);
        }

        // Nếu chỉ có access_token thì gọi userinfo endpoint
        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokens.access_token}` },
        });

        if (!userInfoRes.ok) {
            throw new Error('Không thể lấy thông tin người dùng từ Google.');
        }

        const profile = await userInfoRes.json();
        return {
            provider: 'GOOGLE',
            providerId: profile.sub,
            email: profile.email.toLowerCase(),
            fullName: profile.name,
            avatarUrl: profile.picture,
        };
    }

    /**
     * 1C. GOOGLE: Xác minh Access Token và lấy thông tin người dùng từ Google UserInfo API
     */
    async verifyGoogleAccessToken(accessToken) {
        if (!accessToken) {
            throw new Error('Access Token từ Google không được để trống.');
        }

        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!userInfoRes.ok) {
            throw new Error('Access Token Google không hợp lệ hoặc đã hết hạn.');
        }

        const profile = await userInfoRes.json();
        if (!profile.sub) {
            throw new Error('Không lấy được thông tin định danh (sub) từ Google.');
        }

        return {
            provider: 'GOOGLE',
            providerId: profile.sub,
            email: profile.email ? profile.email.toLowerCase() : null,
            fullName: profile.name || (profile.email ? profile.email.split('@')[0] : 'Khách hàng Google'),
            avatarUrl: profile.picture || null,
        };
    }

    /**
     * 2. FACEBOOK: Xác minh Access Token qua Graph API Debug Token
     * Kiểm tra token thực sự thuộc về App ID của mình và truy vấn profile thật
     */
    async verifyFacebookAccessToken(accessToken) {
        const appId = process.env.FACEBOOK_APP_ID;
        const appSecret = process.env.FACEBOOK_APP_SECRET;
        if (!appId || !appSecret || appId === 'your_facebook_app_id_here') {
            throw new Error('Chưa cấu hình FACEBOOK_APP_ID / FACEBOOK_APP_SECRET trong file .env');
        }

        // Bước 1: Gọi /debug_token để xác thực tính toàn vẹn và ứng dụng sở hữu
        const debugUrl = `https://graph.facebook.com/debug_token?input_token=${accessToken}&access_token=${appId}|${appSecret}`;
        const debugRes = await fetch(debugUrl);
        const debugData = await debugRes.json();

        if (!debugRes.ok || !debugData.data || !debugData.data.is_valid) {
            throw new Error('Facebook Access Token không hợp lệ hoặc đã hết hạn.');
        }

        if (String(debugData.data.app_id) !== String(appId)) {
            throw new Error('Facebook Access Token không thuộc ứng dụng F&B Chain này!');
        }

        // Bước 2: Gọi Graph API /me để lấy thông tin profile đã được cấp quyền
        const meUrl = `https://graph.facebook.com/v21.0/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`;
        const meRes = await fetch(meUrl);
        const profile = await meRes.json();

        if (!meRes.ok || !profile.id) {
            throw new Error('Không thể lấy thông tin người dùng từ Facebook Graph API.');
        }

        return {
            provider: 'FACEBOOK',
            providerId: profile.id, // Định danh duy nhất trên Facebook
            email: profile.email ? profile.email.toLowerCase() : null, // Facebook có thể không trả email
            fullName: profile.name || 'Người dùng Facebook',
            avatarUrl: profile.picture?.data?.url || null,
        };
    }

    /**
     * 2B. FACEBOOK: Đổi Authorization Code lấy Access Token và Profile
     */
    async exchangeFacebookAuthCode({ code, redirectUri }) {
        const appId = process.env.FACEBOOK_APP_ID;
        const appSecret = process.env.FACEBOOK_APP_SECRET;
        if (!appId || !appSecret || appId === 'your_facebook_app_id_here') {
            throw new Error('Chưa cấu hình FACEBOOK_APP_ID / FACEBOOK_APP_SECRET trong file .env');
        }

        const tokenUrl = `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${appSecret}&code=${code}`;
        const tokenRes = await fetch(tokenUrl);
        const tokenData = await tokenRes.json();

        if (!tokenRes.ok || !tokenData.access_token) {
            throw new Error(tokenData.error?.message || 'Không thể đổi code lấy Facebook Access Token.');
        }

        return this.verifyFacebookAccessToken(tokenData.access_token);
    }

    /**
     * 3. ZALO: Đổi Authorization Code với PKCE code_verifier và lấy thông tin người dùng
     */
    async exchangeZaloAuthCode({ code, codeVerifier }) {
        const appId = process.env.ZALO_APP_ID;
        const secretKey = process.env.ZALO_APP_SECRET;
        if (!appId || !secretKey || appId === 'your_zalo_app_id_here') {
            throw new Error('Chưa cấu hình ZALO_APP_ID / ZALO_APP_SECRET trong file .env');
        }

        // Bước 1: Gửi POST lấy access token (kèm secret_key trong headers và code_verifier trong body)
        const tokenParams = new URLSearchParams({
            code,
            app_id: appId,
            grant_type: 'authorization_code',
            code_verifier: codeVerifier,
        });

        const tokenRes = await fetch('https://oauth.zaloapp.com/v4/access_token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                secret_key: secretKey,
            },
            body: tokenParams.toString(),
        });

        const tokenData = await tokenRes.json();
        if (tokenData.error) {
            throw new Error(`Lỗi Zalo OAuth: ${tokenData.error_name || tokenData.error_description || 'Không thể lấy access token'}`);
        }

        const accessToken = tokenData.access_token;
        if (!accessToken) {
            throw new Error('Không nhận được access token từ Zalo.');
        }

        // Bước 2: Gọi Zalo Graph API lấy thông tin người dùng (id, name, picture)
        const profileRes = await fetch('https://graph.zalo.me/v2.0/me?fields=id,name,picture', {
            headers: { access_token: accessToken },
        });

        const profileData = await profileRes.json();
        if (profileData.error) {
            throw new Error(`Lỗi Zalo Profile: ${profileData.message || 'Không thể lấy thông tin người dùng'}`);
        }

        return {
            provider: 'ZALO',
            providerId: String(profileData.id), // Zalo id duy nhất
            email: null, // Zalo không trả email theo mặc định
            fullName: profileData.name || 'Người dùng Zalo',
            avatarUrl: profileData.picture?.data?.url || null,
        };
    }

    /**
     * LIÊN KẾT HOẶC KHỞI TẠO TÀI KHOẢN TRONG CƠ SỞ DỮ LIỆU
     * Dựa trên hồ sơ đã được xác minh bảo mật 100% từ nhà cung cấp
     */
    async findOrCreateSocialUser({ provider, providerId, email, fullName, avatarUrl }) {
        const pool = getPool();

        // 1. Kiểm tra xem tài khoản mạng xã hội này đã được liên kết với User nào chưa
        const socialLinkRes = await pool.request()
            .input('Provider', sql.NVarChar(30), provider)
            .input('ProviderId', sql.NVarChar(100), String(providerId))
            .query(`
                SELECT 
                    sa.UserId,
                    u.RoleId,
                    r.RoleCode,
                    r.RoleName,
                    u.Email,
                    u.FullName,
                    u.AvatarUrl,
                    u.IsActive
                FROM dbo.UserSocialAccounts sa
                INNER JOIN dbo.Users u ON sa.UserId = u.UserId
                INNER JOIN dbo.Roles r ON u.RoleId = r.RoleId
                WHERE sa.Provider = @Provider AND sa.ProviderId = @ProviderId;
            `);

        let user = socialLinkRes.recordset[0];
        let isNewUser = false;

        if (user) {
            // Đã liên kết trước đó
            if (!user.IsActive) {
                throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.');
            }

            // Cập nhật LastLoginAt và AvatarUrl nếu có avatar mới
            await pool.request()
                .input('UserId', sql.Int, user.UserId)
                .input('AvatarUrl', sql.NVarChar(500), avatarUrl || user.AvatarUrl || null)
                .query(`
                    UPDATE dbo.Users 
                    SET LastLoginAt = SYSDATETIME(),
                        AvatarUrl = ISNULL(@AvatarUrl, AvatarUrl),
                        UpdatedAt = SYSDATETIME()
                    WHERE UserId = @UserId;
                `);
        } else {
            // Chưa có trong bảng UserSocialAccounts -> Kiểm tra xem email đã có tài khoản sẵn trong Users chưa
            let existingUser = null;
            if (email) {
                const userCheck = await pool.request()
                    .input('Email', sql.NVarChar(100), email.trim().toLowerCase())
                    .query(`
                        SELECT 
                            u.UserId,
                            u.RoleId,
                            r.RoleCode,
                            r.RoleName,
                            u.Email,
                            u.FullName,
                            u.AvatarUrl,
                            u.IsActive
                        FROM dbo.Users u
                        INNER JOIN dbo.Roles r ON u.RoleId = r.RoleId
                        WHERE u.Email = @Email;
                    `);
                existingUser = userCheck.recordset[0];
            }

            if (existingUser) {
                // Đã có tài khoản Users với email này -> Tự động liên kết tài khoản mạng xã hội vào User này
                user = existingUser;
                if (!user.IsActive) {
                    throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.');
                }

                await pool.request()
                    .input('UserId', sql.Int, user.UserId)
                    .input('Provider', sql.NVarChar(30), provider)
                    .input('ProviderId', sql.NVarChar(100), String(providerId))
                    .input('Email', sql.NVarChar(100), email || null)
                    .input('AvatarUrl', sql.NVarChar(500), avatarUrl || user.AvatarUrl || null)
                    .query(`
                        INSERT INTO dbo.UserSocialAccounts (UserId, Provider, ProviderId, Email)
                        VALUES (@UserId, @Provider, @ProviderId, @Email);

                        UPDATE dbo.Users 
                        SET LastLoginAt = SYSDATETIME(),
                            AvatarUrl = ISNULL(@AvatarUrl, AvatarUrl)
                        WHERE UserId = @UserId;
                    `);
            } else {
                // Tạo tài khoản User mới hoàn toàn (Role = CUSTOMER)
                isNewUser = true;
                const roleRes = await pool.request()
                    .query(`SELECT RoleId FROM dbo.Roles WHERE RoleCode = 'CUSTOMER';`);
                const customerRoleId = roleRes.recordset[0]?.RoleId || 5;

                // Nếu không có email từ nhà cung cấp (Zalo/Facebook), tạo email hệ thống duy nhất
                const finalEmail = email
                    ? email.trim().toLowerCase()
                    : `${provider.toLowerCase()}_${providerId}@social.fnb.local`;

                // Băm mật khẩu ngẫu nhiên an toàn cho tài khoản OAuth
                const dummyPassword = crypto.randomBytes(32).toString('hex');
                const passwordHash = bcrypt.hashSync(dummyPassword, 10);

                const insertUserRes = await pool.request()
                    .input('RoleId', sql.Int, customerRoleId)
                    .input('Email', sql.NVarChar(100), finalEmail)
                    .input('PasswordHash', sql.NVarChar(255), passwordHash)
                    .input('FullName', sql.NVarChar(100), fullName || `Khách hàng ${provider}`)
                    .input('AvatarUrl', sql.NVarChar(500), avatarUrl || null)
                    .query(`
                        INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, AvatarUrl, IsActive, LastLoginAt)
                        OUTPUT INSERTED.UserId, INSERTED.RoleId, INSERTED.Email, INSERTED.FullName, INSERTED.AvatarUrl, INSERTED.CreatedAt
                        VALUES (@RoleId, @Email, @PasswordHash, @FullName, @AvatarUrl, 1, SYSDATETIME());
                    `);

                const createdUser = insertUserRes.recordset[0];

                // Ghi nhận liên kết vào UserSocialAccounts
                await pool.request()
                    .input('UserId', sql.Int, createdUser.UserId)
                    .input('Provider', sql.NVarChar(30), provider)
                    .input('ProviderId', sql.NVarChar(100), String(providerId))
                    .input('Email', sql.NVarChar(100), email || null)
                    .query(`
                        INSERT INTO dbo.UserSocialAccounts (UserId, Provider, ProviderId, Email)
                        VALUES (@UserId, @Provider, @ProviderId, @Email);
                    `);

                // Khởi tạo giỏ hàng trống và sở thích ăn uống mặc định
                await pool.request()
                    .input('UserId', sql.Int, createdUser.UserId)
                    .query(`
                        INSERT INTO dbo.Carts (UserId, BranchId) VALUES (@UserId, NULL);
                        INSERT INTO dbo.CustomerPreferences (UserId, IsVegetarian, MaxSpicyLevel, Notes) VALUES (@UserId, 0, 3, NULL);
                    `);

                user = {
                    ...createdUser,
                    RoleCode: 'CUSTOMER',
                    RoleName: 'Khách hàng',
                    IsActive: true,
                };
            }
        }

        // Tạo JWT Token của hệ thống F&B Chain
        const payload = {
            userId: user.UserId,
            roleId: user.RoleId,
            roleCode: user.RoleCode,
            roleName: user.RoleName,
            email: user.Email,
            fullName: user.FullName,
            branchId: null,
            branchName: null,
        };

        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

        return {
            token,
            user,
            isNewUser,
            provider,
        };
    }
}

module.exports = new OAuthService();
