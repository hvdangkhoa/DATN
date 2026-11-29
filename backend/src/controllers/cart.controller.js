/**
 * cart.controller.js
 */

const cartService = require('../services/cart.service');

async function getCart(req, res, next) {
    try {
        const cart = await cartService.getCart(req.user.userId);
        res.status(200).json({ success: true, data: cart, message: 'Lấy giỏ hàng thành công.' });
    } catch (err) {
        next(err);
    }
}

async function addToCart(req, res, next) {
    try {
        const cart = await cartService.addToCart(req.user.userId, req.body);
        res.status(200).json({ success: true, data: cart, message: 'Đã thêm món vào giỏ hàng.' });
    } catch (err) {
        next(err);
    }
}

async function updateCartItem(req, res, next) {
    try {
        const cart = await cartService.updateCartItem(req.user.userId, parseInt(req.params.id, 10), req.body);
        res.status(200).json({ success: true, data: cart, message: 'Cập nhật giỏ hàng thành công.' });
    } catch (err) {
        next(err);
    }
}

async function removeCartItem(req, res, next) {
    try {
        const cart = await cartService.removeCartItem(req.user.userId, parseInt(req.params.id, 10));
        res.status(200).json({ success: true, data: cart, message: 'Đã xóa món khỏi giỏ hàng.' });
    } catch (err) {
        next(err);
    }
}

async function clearCart(req, res, next) {
    try {
        const cart = await cartService.clearCart(req.user.userId);
        res.status(200).json({ success: true, data: cart, message: 'Đã làm trống giỏ hàng.' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
};
