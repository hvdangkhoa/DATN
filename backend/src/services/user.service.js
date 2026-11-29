/**
 * user.service.js
 * Quản lý hồ sơ cá nhân, địa chỉ, sở thích ăn uống và quản trị người dùng
 */

const { getPool, sql } = require('../config/database');

async function getProfile(userId) {
    const pool = getPool();
    const result = await pool.request()
        .input('UserId', sql.Int, userId)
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
                u.IsActive,
                u.CreatedAt,
                e.Position,
                e.BranchId,
                b.BranchName
            FROM dbo.Users u
            INNER JOIN dbo.Roles r ON u.RoleId = r.RoleId
            LEFT JOIN dbo.Employees e ON u.UserId = e.UserId
            LEFT JOIN dbo.Branches b ON e.BranchId = b.BranchId
            WHERE u.UserId = @UserId;
        `);

    return result.recordset[0] || null;
}

async function updateProfile(userId, { fullName, phone, avatarUrl }) {
    const pool = getPool();
    await pool.request()
        .input('UserId', sql.Int, userId)
        .input('FullName', sql.NVarChar(100), fullName ? fullName.trim() : null)
        .input('Phone', sql.NVarChar(20), phone ? phone.trim() : null)
        .input('AvatarUrl', sql.NVarChar(500), avatarUrl || null)
        .query(`
            UPDATE dbo.Users 
            SET 
                FullName = ISNULL(@FullName, FullName),
                Phone = ISNULL(@Phone, Phone),
                AvatarUrl = ISNULL(@AvatarUrl, AvatarUrl),
                UpdatedAt = SYSDATETIME()
            WHERE UserId = @UserId;
        `);

    return getProfile(userId);
}

// =================== SỔ ĐỊA CHỈ ===================
async function getAddresses(userId) {
    const pool = getPool();
    const result = await pool.request()
        .input('UserId', sql.Int, userId)
        .query(`
            SELECT AddressId, UserId, Label, RecipientName, Phone, AddressLine, Latitude, Longitude, IsDefault
            FROM dbo.CustomerAddresses
            WHERE UserId = @UserId
            ORDER BY IsDefault DESC, AddressId DESC;
        `);
    return result.recordset;
}

async function addAddress(userId, { label, recipientName, phone, addressLine, latitude, longitude, isDefault }) {
    const pool = getPool();
    if (isDefault) {
        await pool.request()
            .input('UserId', sql.Int, userId)
            .query(`UPDATE dbo.CustomerAddresses SET IsDefault = 0 WHERE UserId = @UserId;`);
    }

    const result = await pool.request()
        .input('UserId', sql.Int, userId)
        .input('Label', sql.NVarChar(50), label || 'Nhà riêng')
        .input('RecipientName', sql.NVarChar(100), recipientName)
        .input('Phone', sql.NVarChar(20), phone)
        .input('AddressLine', sql.NVarChar(255), addressLine)
        .input('Latitude', sql.Decimal(9, 6), latitude || null)
        .input('Longitude', sql.Decimal(9, 6), longitude || null)
        .input('IsDefault', sql.Bit, isDefault ? 1 : 0)
        .query(`
            INSERT INTO dbo.CustomerAddresses (UserId, Label, RecipientName, Phone, AddressLine, Latitude, Longitude, IsDefault)
            OUTPUT INSERTED.*
            VALUES (@UserId, @Label, @RecipientName, @Phone, @AddressLine, @Latitude, @Longitude, @IsDefault);
        `);
    return result.recordset[0];
}

async function deleteAddress(userId, addressId) {
    const pool = getPool();
    await pool.request()
        .input('UserId', sql.Int, userId)
        .input('AddressId', sql.Int, addressId)
        .query(`DELETE FROM dbo.CustomerAddresses WHERE AddressId = @AddressId AND UserId = @UserId;`);
    return true;
}

// =================== SỞ THÍCH ĂN UỐNG (CHO AI) ===================
async function getPreferences(userId) {
    const pool = getPool();
    const result = await pool.request()
        .input('UserId', sql.Int, userId)
        .query(`
            SELECT UserId, IsVegetarian, MaxSpicyLevel, Notes, UpdatedAt
            FROM dbo.CustomerPreferences
            WHERE UserId = @UserId;
        `);
    return result.recordset[0] || { UserId: userId, IsVegetarian: false, MaxSpicyLevel: 3, Notes: null };
}

async function updatePreferences(userId, { isVegetarian, maxSpicyLevel, notes }) {
    const pool = getPool();
    const result = await pool.request()
        .input('UserId', sql.Int, userId)
        .input('IsVegetarian', sql.Bit, isVegetarian ? 1 : 0)
        .input('MaxSpicyLevel', sql.TinyInt, maxSpicyLevel !== undefined ? maxSpicyLevel : 3)
        .input('Notes', sql.NVarChar(500), notes || null)
        .query(`
            IF EXISTS (SELECT 1 FROM dbo.CustomerPreferences WHERE UserId = @UserId)
            BEGIN
                UPDATE dbo.CustomerPreferences
                SET IsVegetarian = @IsVegetarian,
                    MaxSpicyLevel = @MaxSpicyLevel,
                    Notes = @Notes,
                    UpdatedAt = SYSDATETIME()
                OUTPUT INSERTED.*
                WHERE UserId = @UserId;
            END
            ELSE
            BEGIN
                INSERT INTO dbo.CustomerPreferences (UserId, IsVegetarian, MaxSpicyLevel, Notes)
                OUTPUT INSERTED.*
                VALUES (@UserId, @IsVegetarian, @MaxSpicyLevel, @Notes);
            END
        `);
    return result.recordset[0];
}

// =================== QUẢN TRỊ USERS (ADMIN/MANAGER) ===================
async function getAllUsers({ roleCode, search, branchId }) {
    const pool = getPool();
    let query = `
        SELECT 
            u.UserId,
            u.RoleId,
            r.RoleCode,
            r.RoleName,
            u.Email,
            u.FullName,
            u.Phone,
            u.IsActive,
            u.CreatedAt,
            u.LastLoginAt,
            e.Position,
            e.BranchId,
            b.BranchName
        FROM dbo.Users u
        INNER JOIN dbo.Roles r ON u.RoleId = r.RoleId
        LEFT JOIN dbo.Employees e ON u.UserId = e.UserId
        LEFT JOIN dbo.Branches b ON e.BranchId = b.BranchId
        WHERE 1 = 1
    `;

    const req = pool.request();
    if (roleCode) {
        query += ` AND r.RoleCode = @RoleCode`;
        req.input('RoleCode', sql.NVarChar(30), roleCode);
    }
    if (branchId) {
        query += ` AND e.BranchId = @BranchId`;
        req.input('BranchId', sql.Int, branchId);
    }
    if (search) {
        query += ` AND (u.FullName LIKE @Search OR u.Email LIKE @Search OR u.Phone LIKE @Search)`;
        req.input('Search', sql.NVarChar(100), `%${search}%`);
    }
    query += ` ORDER BY u.UserId DESC;`;

    const result = await req.query(query);
    return result.recordset;
}

module.exports = {
    getProfile,
    updateProfile,
    getAddresses,
    addAddress,
    deleteAddress,
    getPreferences,
    updatePreferences,
    getAllUsers,
};
