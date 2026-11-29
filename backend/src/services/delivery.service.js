/**
 * delivery.service.js
 * Quản lý giao vận đơn hàng cho Nhân viên giao hàng (Shipper)
 */

const { getPool, sql } = require('../config/database');

async function getMyDeliveries(shipperId, status) {
    const pool = getPool();
    let query = `
        SELECT 
            d.DeliveryId,
            d.OrderId,
            o.OrderCode,
            o.BranchId,
            b.BranchName,
            b.Address AS BranchAddress,
            b.Phone AS BranchPhone,
            o.RecipientName,
            o.RecipientPhone,
            o.DeliveryAddress,
            o.TotalAmount,
            o.PaymentMethod,
            o.PaymentStatus,
            o.Note AS OrderNote,
            d.DeliveryStatus,
            d.AssignedAt,
            d.PickedUpAt,
            d.DeliveredAt,
            d.CurrentLatitude,
            d.CurrentLongitude,
            d.FailureReason
        FROM dbo.Deliveries d
        INNER JOIN dbo.Orders o ON d.OrderId = o.OrderId
        INNER JOIN dbo.Branches b ON o.BranchId = b.BranchId
        WHERE d.ShipperId = @ShipperId
    `;

    const req = pool.request().input('ShipperId', sql.Int, shipperId);
    if (status) {
        query += ` AND d.DeliveryStatus = @Status`;
        req.input('Status', sql.NVarChar(30), status);
    }
    query += ` ORDER BY d.DeliveryId DESC;`;

    const result = await req.query(query);
    return result.recordset;
}

async function getAvailableDeliveries(branchId) {
    const pool = getPool();
    let query = `
        SELECT 
            d.DeliveryId,
            d.OrderId,
            o.OrderCode,
            o.BranchId,
            b.BranchName,
            o.RecipientName,
            o.RecipientPhone,
            o.DeliveryAddress,
            o.TotalAmount,
            o.PaymentMethod,
            o.PaymentStatus,
            o.Status AS OrderStatus,
            d.DeliveryStatus,
            d.AssignedAt
        FROM dbo.Deliveries d
        INNER JOIN dbo.Orders o ON d.OrderId = o.OrderId
        INNER JOIN dbo.Branches b ON o.BranchId = b.BranchId
        WHERE o.Status IN ('CONFIRMED', 'PREPARING', 'READY')
          AND d.DeliveryStatus IN ('ASSIGNED')
    `;

    const req = pool.request();
    if (branchId) {
        query += ` AND o.BranchId = @BranchId`;
        req.input('BranchId', sql.Int, branchId);
    }
    query += ` ORDER BY d.DeliveryId ASC;`;

    const result = await req.query(query);
    return result.recordset;
}

async function assignShipper(deliveryId, shipperId, assignedBy) {
    const pool = getPool();
    const result = await pool.request()
        .input('DeliveryId', sql.Int, deliveryId)
        .input('ShipperId', sql.Int, shipperId)
        .input('AssignedBy', sql.Int, assignedBy)
        .query(`
            UPDATE dbo.Deliveries
            SET 
                ShipperId = @ShipperId,
                AssignedBy = @AssignedBy,
                AssignedAt = SYSDATETIME(),
                DeliveryStatus = 'ASSIGNED'
            OUTPUT INSERTED.*
            WHERE DeliveryId = @DeliveryId;
        `);
    return result.recordset[0];
}

async function updateDeliveryProgress(deliveryId, shipperId, { status, latitude, longitude, failureReason }) {
    const validStatuses = ['ASSIGNED', 'PICKED_UP', 'DELIVERING', 'DELIVERED', 'FAILED'];
    if (!validStatuses.includes(status)) {
        throw new Error(`Trạng thái giao hàng không hợp lệ: ${status}`);
    }

    const pool = getPool();
    const delivRes = await pool.request()
        .input('DeliveryId', sql.Int, deliveryId)
        .input('ShipperId', sql.Int, shipperId)
        .query(`SELECT DeliveryId, OrderId FROM dbo.Deliveries WHERE DeliveryId = @DeliveryId AND ShipperId = @ShipperId;`);

    const delivery = delivRes.recordset[0];
    if (!delivery) throw new Error('Không tìm thấy thông tin đơn giao hàng của bạn.');

    const isDelivered = status === 'DELIVERED';
    const isPickedUp = status === 'PICKED_UP';
    const isFailed = status === 'FAILED';

    await pool.request()
        .input('DeliveryId', sql.Int, deliveryId)
        .input('Status', sql.NVarChar(30), status)
        .input('Latitude', sql.Decimal(9, 6), latitude || null)
        .input('Longitude', sql.Decimal(9, 6), longitude || null)
        .input('FailureReason', sql.NVarChar(255), failureReason || null)
        .query(`
            UPDATE dbo.Deliveries
            SET 
                DeliveryStatus = @Status,
                PickedUpAt = CASE WHEN @Status IN ('PICKED_UP', 'DELIVERING') AND PickedUpAt IS NULL THEN SYSDATETIME() ELSE PickedUpAt END,
                DeliveredAt = CASE WHEN @Status = 'DELIVERED' THEN SYSDATETIME() ELSE DeliveredAt END,
                CurrentLatitude = ISNULL(@Latitude, CurrentLatitude),
                CurrentLongitude = ISNULL(@Longitude, CurrentLongitude),
                LocationUpdatedAt = SYSDATETIME(),
                FailureReason = ISNULL(@FailureReason, FailureReason)
            WHERE DeliveryId = @DeliveryId;
        `);

    // Đồng bộ trạng thái sang bảng Orders
    let orderStatus = null;
    if (status === 'DELIVERING') orderStatus = 'DELIVERING';
    if (status === 'DELIVERED') orderStatus = 'COMPLETED';
    if (status === 'FAILED') orderStatus = 'CANCELLED';

    if (orderStatus) {
        await pool.request()
            .input('OrderId', sql.Int, delivery.OrderId)
            .input('OrderStatus', sql.NVarChar(30), orderStatus)
            .input('ShipperId', sql.Int, shipperId)
            .query(`
                UPDATE dbo.Orders 
                SET Status = @OrderStatus,
                    CompletedAt = CASE WHEN @OrderStatus = 'COMPLETED' THEN SYSDATETIME() ELSE CompletedAt END,
                    UpdatedAt = SYSDATETIME()
                WHERE OrderId = @OrderId;

                INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note)
                VALUES (@OrderId, @OrderStatus, @ShipperId, N'Shipper cập nhật tiến độ giao hàng');
            `);

        // Nếu giao thành công và là đơn COD thì cập nhật thanh toán
        if (orderStatus === 'COMPLETED') {
            await pool.request()
                .input('OrderId', sql.Int, delivery.OrderId)
                .query(`
                    UPDATE dbo.Orders SET PaymentStatus = 'PAID', PaidAt = SYSDATETIME() WHERE OrderId = @OrderId AND PaymentMethod = 'COD';
                    UPDATE dbo.Payments SET Status = 'SUCCESS', PaidAt = SYSDATETIME() WHERE OrderId = @OrderId AND Provider = 'COD';
                `);
        }
    }

    return delivery;
}

module.exports = {
    getMyDeliveries,
    getAvailableDeliveries,
    assignShipper,
    updateDeliveryProgress,
};
