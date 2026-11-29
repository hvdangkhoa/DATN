/**
 * branch.service.js
 * Quản lý chi nhánh
 */

const { getPool, sql } = require('../config/database');

async function getAllBranches() {
    const pool = getPool();
    const result = await pool.request().query(`
        SELECT 
            b.BranchId,
            b.BranchCode,
            b.BranchName,
            b.Address,
            b.City,
            b.Phone,
            b.Latitude,
            b.Longitude,
            b.OpenTime,
            b.CloseTime,
            b.IsActive,
            b.ManagerUserId,
            u.FullName AS ManagerName,
            u.Email AS ManagerEmail
        FROM dbo.Branches b
        LEFT JOIN dbo.Users u ON b.ManagerUserId = u.UserId
        ORDER BY b.BranchId ASC;
    `);
    return result.recordset;
}

async function getBranchById(id) {
    const pool = getPool();
    const result = await pool.request()
        .input('BranchId', sql.Int, id)
        .query(`
            SELECT 
                b.BranchId,
                b.BranchCode,
                b.BranchName,
                b.Address,
                b.City,
                b.Phone,
                b.Latitude,
                b.Longitude,
                b.OpenTime,
                b.CloseTime,
                b.IsActive,
                b.ManagerUserId,
                u.FullName AS ManagerName,
                u.Email AS ManagerEmail
            FROM dbo.Branches b
            LEFT JOIN dbo.Users u ON b.ManagerUserId = u.UserId
            WHERE b.BranchId = @BranchId;
        `);
    return result.recordset[0] || null;
}

async function createBranch(data) {
    const { branchCode, branchName, address, phone, latitude, longitude, openTime, closeTime, managerUserId } = data;
    const pool = getPool();
    const result = await pool.request()
        .input('BranchCode', sql.NVarChar(20), branchCode)
        .input('BranchName', sql.NVarChar(100), branchName)
        .input('Address', sql.NVarChar(255), address)
        .input('Phone', sql.NVarChar(20), phone)
        .input('Latitude', sql.Decimal(9, 6), latitude || 10.776000)
        .input('Longitude', sql.Decimal(9, 6), longitude || 106.700000)
        .input('OpenTime', sql.VarChar(10), openTime || '07:00')
        .input('CloseTime', sql.VarChar(10), closeTime || '22:30')
        .input('ManagerUserId', sql.Int, managerUserId || null)
        .query(`
            INSERT INTO dbo.Branches (BranchCode, BranchName, Address, Phone, Latitude, Longitude, OpenTime, CloseTime, ManagerUserId)
            OUTPUT INSERTED.*
            VALUES (@BranchCode, @BranchName, @Address, @Phone, @Latitude, @Longitude, @OpenTime, @CloseTime, @ManagerUserId);
        `);
    return result.recordset[0];
}

async function updateBranch(id, data) {
    const { branchName, address, phone, openTime, closeTime, isActive, managerUserId } = data;
    const pool = getPool();
    await pool.request()
        .input('BranchId', sql.Int, id)
        .input('BranchName', sql.NVarChar(100), branchName || null)
        .input('Address', sql.NVarChar(255), address || null)
        .input('Phone', sql.NVarChar(20), phone || null)
        .input('OpenTime', sql.VarChar(10), openTime || null)
        .input('CloseTime', sql.VarChar(10), closeTime || null)
        .input('IsActive', sql.Bit, isActive !== undefined ? (isActive ? 1 : 0) : null)
        .input('ManagerUserId', sql.Int, managerUserId || null)
        .query(`
            UPDATE dbo.Branches
            SET 
                BranchName = ISNULL(@BranchName, BranchName),
                Address = ISNULL(@Address, Address),
                Phone = ISNULL(@Phone, Phone),
                OpenTime = ISNULL(@OpenTime, OpenTime),
                CloseTime = ISNULL(@CloseTime, CloseTime),
                IsActive = ISNULL(@IsActive, IsActive),
                ManagerUserId = ISNULL(@ManagerUserId, ManagerUserId)
            WHERE BranchId = @BranchId;
        `);
    return getBranchById(id);
}

module.exports = {
    getAllBranches,
    getBranchById,
    createBranch,
    updateBranch,
};
