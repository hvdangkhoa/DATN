/**
 * delivery.controller.js
 */

const deliveryService = require('../services/delivery.service');
const { getPool, sql } = require('../config/database');

async function getMyDeliveries(req, res, next) {
    try {
        const deliveries = await deliveryService.getMyDeliveries(req.user.userId, req.query.status);
        res.status(200).json({ success: true, total: deliveries.length, data: deliveries, message: 'Lấy danh sách đơn giao của shipper thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getAvailableDeliveries(req, res, next) {
    try {
        const branchId = req.query.branchId ? parseInt(req.query.branchId, 10) : req.user.branchId;
        const deliveries = await deliveryService.getAvailableDeliveries(branchId);
        res.status(200).json({ success: true, total: deliveries.length, data: deliveries, message: 'Lấy đơn hàng cần giao thành công.' });
    } catch (err) {
        next(err);
    }
}

async function assignShipper(req, res, next) {
    try {
        let { deliveryId, orderId, shipperId } = req.body;
        // Nếu user là SHIPPER, tự gán cho chính mình
        if (req.user.roleCode === 'SHIPPER') {
            shipperId = req.user.userId;
        }

        // Nếu truyền orderId thay vì deliveryId, tìm hoặc tạo record Deliveries tương ứng
        if (!deliveryId && orderId) {
            const pool = getPool();
            const found = await pool.request()
                .input('OrderId', sql.Int, orderId)
                .query(`SELECT TOP 1 DeliveryId FROM dbo.Deliveries WHERE OrderId = @OrderId;`);

            if (found.recordset && found.recordset[0]) {
                deliveryId = found.recordset[0].DeliveryId;
            } else {
                const inserted = await pool.request()
                    .input('OrderId', sql.Int, orderId)
                    .query(`
                        INSERT INTO dbo.Deliveries (OrderId, DeliveryStatus)
                        OUTPUT INSERTED.DeliveryId
                        VALUES (@OrderId, 'ASSIGNED');
                    `);
                deliveryId = inserted.recordset[0].DeliveryId;
            }
        }

        if (!deliveryId) {
            return res.status(400).json({ success: false, message: 'Thiếu thông tin deliveryId hoặc orderId.' });
        }

        const assigned = await deliveryService.assignShipper(deliveryId, shipperId, req.user.userId);
        res.status(200).json({ success: true, data: assigned, message: 'Nhận đơn / điều phối shipper thành công.' });
    } catch (err) {
        res.status(400).json({ success: false, data: null, message: err.message });
    }
}

async function updateDeliveryProgress(req, res, next) {
    try {
        const updated = await deliveryService.updateDeliveryProgress(parseInt(req.params.id, 10), req.user.userId, req.body);
        res.status(200).json({ success: true, data: updated, message: 'Cập nhật tiến độ giao hàng thành công.' });
    } catch (err) {
        res.status(400).json({ success: false, data: null, message: err.message });
    }
}

module.exports = {
    getMyDeliveries,
    getAvailableDeliveries,
    assignShipper,
    updateDeliveryProgress,
};
