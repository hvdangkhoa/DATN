/**
 * stats.service.js
 * Thống kê doanh thu, số lượng đơn hàng và cảnh báo tồn kho
 */

const { getPool, sql } = require('../config/database');

async function getDashboardOverview(branchId) {
    const pool = getPool();
    const req = pool.request();

    let branchClause = '';
    if (branchId) {
        branchClause = ' WHERE BranchId = @BranchId';
        req.input('BranchId', sql.Int, parseInt(branchId, 10));
    }

    // Doanh thu tổng và hôm nay
    const revenueRes = await req.query(`
        SELECT 
            COUNT(1) AS TotalOrders,
            ISNULL(SUM(CASE WHEN Status = 'COMPLETED' THEN TotalAmount ELSE 0 END), 0) AS TotalRevenue,
            ISNULL(SUM(CASE WHEN Status = 'COMPLETED' AND CAST(CreatedAt AS DATE) = CAST(SYSDATETIME() AS DATE) THEN TotalAmount ELSE 0 END), 0) AS RevenueToday,
            ISNULL(SUM(CASE WHEN Status = 'PENDING' THEN 1 ELSE 0 END), 0) AS PendingOrders,
            ISNULL(SUM(CASE WHEN Status = 'PREPARING' THEN 1 ELSE 0 END), 0) AS PreparingOrders,
            ISNULL(SUM(CASE WHEN Status = 'DELIVERING' THEN 1 ELSE 0 END), 0) AS DeliveringOrders,
            ISNULL(SUM(CASE WHEN Status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS CompletedOrders,
            ISNULL(SUM(CASE WHEN Status = 'CANCELLED' THEN 1 ELSE 0 END), 0) AS CancelledOrders
        FROM dbo.Orders
        ${branchClause};
    `);

    // Top 5 món bán chạy nhất
    const topItemsRes = await pool.request().query(`
        SELECT TOP 5 ItemId, ItemName, CategoryName, BasePrice, TotalOrdersCount, TotalQuantitySold, TotalRevenue
        FROM dbo.vw_MenuItemPopularity
        ORDER BY TotalQuantitySold DESC;
    `);

    // Danh sách nguyên liệu tồn dưới ngưỡng
    let lowStockQuery = `
        SELECT BranchId, BranchName, IngredientName, Unit, QuantityOnHand, MinThreshold, DeficitQuantity
        FROM dbo.vw_BranchLowStock
    `;
    const lowStockReq = pool.request();
    if (branchId) {
        lowStockQuery += ` WHERE BranchId = @LowBranchId`;
        lowStockReq.input('LowBranchId', sql.Int, parseInt(branchId, 10));
    }
    const lowStockRes = await lowStockReq.query(lowStockQuery);

    return {
        metrics: revenueRes.recordset[0],
        topSellingItems: topItemsRes.recordset,
        lowStockAlerts: lowStockRes.recordset,
    };
}

async function getRevenueChart(branchId, days = 7) {
    const pool = getPool();
    let query = `
        SELECT TOP (@Days)
            OrderDate,
            PaymentMethod,
            CompletedOrderCount,
            TotalRevenue
        FROM dbo.vw_BranchDailyRevenue
        WHERE 1 = 1
    `;

    const req = pool.request().input('Days', sql.Int, days * 3);
    if (branchId) {
        query += ` AND BranchId = @BranchId`;
        req.input('BranchId', sql.Int, parseInt(branchId, 10));
    }
    query += ` ORDER BY OrderDate DESC;`;

    const result = await req.query(query);
    return result.recordset;
}

module.exports = {
    getDashboardOverview,
    getRevenueChart,
};
