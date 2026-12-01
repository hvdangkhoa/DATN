/**
 * auth.service.js
 * Xử lý logic đăng nhập, đăng ký và sinh JWT token
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'fnb_super_secret_jwt_key_2026_graduation_project';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Đăng nhập người dùng (hỗ trợ cả 5 vai trò)
 */
async function login(email, password) {
    if (!email || !password) {
        throw new Error('Vui lòng cung cấp email và mật khẩu.');
    }

    const pool = getPool();
    // Parameterized query chống SQL Injection
    const result = await pool.request()
        .input('Email', sql.NVarChar(100), email.trim().toLowerCase())
        .query(`
            SELECT 
                u.UserId,
                u.RoleId,
                r.RoleCode,
                r.RoleName,
                u.Email,
                u.PasswordHash,
                u.FullName,
                u.Phone,
                u.AvatarUrl,
                u.IsActive,
                e.BranchId,
                b.BranchName
            FROM dbo.Users u
            INNER JOIN dbo.Roles r ON u.RoleId = r.RoleId
            LEFT JOIN dbo.Employees e ON u.UserId = e.UserId
            LEFT JOIN dbo.Branches b ON e.BranchId = b.BranchId
            WHERE u.Email = @Email;
        `);

    const user = result.recordset[0];
    if (!user) {
        throw new Error('Email hoặc mật khẩu không chính xác.');
    }

    if (!user.IsActive) {
        throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.');
    }

    // So khớp mật khẩu với mã băm Bcrypt
    const isMatch = bcrypt.compareSync(password, user.PasswordHash);
    if (!isMatch) {
        throw new Error('Email hoặc mật khẩu không chính xác.');
    }

    // Cập nhật thời điểm đăng nhập gần nhất
    await pool.request()
        .input('UserId', sql.Int, user.UserId)
        .query(`UPDATE dbo.Users SET LastLoginAt = SYSDATETIME() WHERE UserId = @UserId;`);

    // Tạo payload JWT
    const payload = {
        userId: user.UserId,
        roleId: user.RoleId,
        roleCode: user.RoleCode,
        roleName: user.RoleName,
        email: user.Email,
        fullName: user.FullName,
        branchId: user.BranchId || null,
        branchName: user.BranchName || null,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    // Loại bỏ PasswordHash trước khi trả về
    delete user.PasswordHash;

    return {
        token,
        user,
    };
}

/**
 * Đăng ký tài khoản Khách hàng mới (Role = CUSTOMER)
 */
async function register(data) {
    const { email, password, fullName, phone } = data;

    if (!email || !password || !fullName) {
        throw new Error('Email, mật khẩu và họ tên là bắt buộc.');
    }

    const pool = getPool();

    // Kiểm tra email đã tồn tại chưa
    const checkEmail = await pool.request()
        .input('Email', sql.NVarChar(100), email.trim().toLowerCase())
        .query(`SELECT UserId FROM dbo.Users WHERE Email = @Email;`);

    if (checkEmail.recordset.length > 0) {
        throw new Error('Email này đã được sử dụng. Vui lòng chọn email khác.');
    }

    // Băm mật khẩu bằng Bcrypt cost factor 10
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    // Lấy RoleId của CUSTOMER
    const roleRes = await pool.request()
        .query(`SELECT RoleId FROM dbo.Roles WHERE RoleCode = 'CUSTOMER';`);
    const customerRoleId = roleRes.recordset[0]?.RoleId || 5;

    // Chèn User mới
    const insertRes = await pool.request()
        .input('RoleId', sql.Int, customerRoleId)
        .input('Email', sql.NVarChar(100), email.trim().toLowerCase())
        .input('PasswordHash', sql.NVarChar(255), passwordHash)
        .input('FullName', sql.NVarChar(100), fullName.trim())
        .input('Phone', sql.NVarChar(20), phone ? phone.trim() : null)
        .query(`
            INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, Phone, IsActive)
            OUTPUT INSERTED.UserId, INSERTED.RoleId, INSERTED.Email, INSERTED.FullName, INSERTED.Phone, INSERTED.CreatedAt
            VALUES (@RoleId, @Email, @PasswordHash, @FullName, @Phone, 1);
        `);

    const newUser = insertRes.recordset[0];

    // Tự động khởi tạo giỏ hàng trống và cấu hình sở thích ăn uống mặc định
    await pool.request()
        .input('UserId', sql.Int, newUser.UserId)
        .query(`
            INSERT INTO dbo.Carts (UserId, BranchId) VALUES (@UserId, NULL);
            INSERT INTO dbo.CustomerPreferences (UserId, IsVegetarian, MaxSpicyLevel, Notes) VALUES (@UserId, 0, 3, NULL);
        `);

    // Sinh token cho khách hàng mới đăng ký luôn
    const payload = {
        userId: newUser.UserId,
        roleId: newUser.RoleId,
        roleCode: 'CUSTOMER',
        roleName: 'Khách hàng',
        email: newUser.Email,
        fullName: newUser.FullName,
        branchId: null,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    return {
        token,
        user: {
            ...newUser,
            RoleCode: 'CUSTOMER',
            RoleName: 'Khách hàng',
        },
    };
}

/**
 * Đăng nhập bằng tài khoản mạng xã hội (Google / Gmail, Facebook, Zalo)
 * Dành cho vai trò Khách hàng (CUSTOMER)
 */
async function socialLogin({ provider, email, fullName, avatarUrl, providerId }) {
    if (!provider) {
        throw new Error('Loại tài khoản mạng xã hội (provider) là bắt buộc.');
    }

    const normalizedProvider = provider.toUpperCase();
    if (!['GOOGLE', 'GMAIL', 'FACEBOOK', 'ZALO'].includes(normalizedProvider)) {
        throw new Error('Chỉ hỗ trợ đăng nhập qua Google, Facebook hoặc Zalo.');
    }

    // Chuẩn hóa email
    let cleanEmail = email ? email.trim().toLowerCase() : null;
    if (!cleanEmail) {
        const id = providerId || Math.floor(100000 + Math.random() * 900000);
        cleanEmail = `${normalizedProvider.toLowerCase()}_${id}@social.fnb.local`;
    }

    const cleanFullName = (fullName && fullName.trim()) ? fullName.trim() : `Người dùng ${normalizedProvider}`;
    const pool = getPool();

    // 1. Kiểm tra xem người dùng đã tồn tại qua email chưa
    const checkUser = await pool.request()
        .input('Email', sql.NVarChar(100), cleanEmail)
        .query(`
            SELECT 
                u.UserId,
                u.RoleId,
                r.RoleCode,
                r.RoleName,
                u.Email,
                u.FullName,
                u.Phone,
                u.AvatarUrl,
                u.IsActive
            FROM dbo.Users u
            INNER JOIN dbo.Roles r ON u.RoleId = r.RoleId
            WHERE u.Email = @Email;
        `);

    let user = checkUser.recordset[0];
    let isNewUser = false;

    if (user) {
        // Tài khoản đã tồn tại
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

        if (avatarUrl && !user.AvatarUrl) {
            user.AvatarUrl = avatarUrl;
        }
    } else {
        // Chưa có -> Tạo tài khoản Khách hàng mới (Role = CUSTOMER)
        isNewUser = true;

        // Lấy RoleId cho CUSTOMER
        const roleRes = await pool.request()
            .query(`SELECT RoleId FROM dbo.Roles WHERE RoleCode = 'CUSTOMER';`);
        const customerRoleId = roleRes.recordset[0]?.RoleId || 5;

        // Mật khẩu ngẫu nhiên băm bcrypt cho tài khoản mạng xã hội
        const randomSalt = bcrypt.genSaltSync(10);
        const dummyPasswordHash = bcrypt.hashSync(`SocialAuth_${normalizedProvider}_${Date.now()}_${Math.random()}`, randomSalt);

        const insertRes = await pool.request()
            .input('RoleId', sql.Int, customerRoleId)
            .input('Email', sql.NVarChar(100), cleanEmail)
            .input('PasswordHash', sql.NVarChar(255), dummyPasswordHash)
            .input('FullName', sql.NVarChar(100), cleanFullName)
            .input('AvatarUrl', sql.NVarChar(500), avatarUrl || null)
            .query(`
                INSERT INTO dbo.Users (RoleId, Email, PasswordHash, FullName, AvatarUrl, IsActive, LastLoginAt)
                OUTPUT INSERTED.UserId, INSERTED.RoleId, INSERTED.Email, INSERTED.FullName, INSERTED.AvatarUrl, INSERTED.CreatedAt
                VALUES (@RoleId, @Email, @PasswordHash, @FullName, @AvatarUrl, 1, SYSDATETIME());
            `);

        const createdUser = insertRes.recordset[0];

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

    // 2. Tạo JWT Token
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
        provider: normalizedProvider,
    };
}

module.exports = {
    login,
    register,
    socialLogin,
};
