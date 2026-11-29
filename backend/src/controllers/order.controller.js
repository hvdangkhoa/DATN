/**
 * order.controller.js
 */

const orderService = require('../services/order.service');

async function createOrder(req, res, next) {
    try {
        const order = await orderService.createOrder(req.user.userId, req.body);
        res.status(201).json({ success: true, data: order, message: 'Đặt hàng thành công.' });
    } catch (err) {
        res.status(400).json({ success: false, data: null, message: err.message });
    }
}

async function getOrders(req, res, next) {
    try {
        const orders = await orderService.getOrders(req.user, req.query);
        res.status(200).json({ success: true, total: orders.length, data: orders, message: 'Lấy danh sách đơn hàng thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getOrderById(req, res, next) {
    try {
        const order = await orderService.getOrderById(parseInt(req.params.id, 10), req.user);
        if (!order) {
            return res.status(404).json({ success: false, data: null, message: 'Không tìm thấy đơn hàng.' });
        }
        res.status(200).json({ success: true, data: order, message: 'Lấy thông tin đơn hàng thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updateOrderStatus(req, res, next) {
    try {
        const { status, note } = req.body;
        const updated = await orderService.updateOrderStatus(parseInt(req.params.id, 10), status, req.user, note);
        res.status(200).json({ success: true, data: updated, message: 'Cập nhật trạng thái đơn thành công.' });
    } catch (err) {
        res.status(400).json({ success: false, data: null, message: err.message });
    }
}

async function cancelOrder(req, res, next) {
    try {
        const { reason } = req.body;
        const cancelled = await orderService.cancelOrder(parseInt(req.params.id, 10), req.user, reason);
        res.status(200).json({ success: true, data: cancelled, message: 'Hủy đơn hàng thành công.' });
    } catch (err) {
        res.status(400).json({ success: false, data: null, message: err.message });
    }
}

module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    updateOrderStatus,
    cancelOrder,
};
