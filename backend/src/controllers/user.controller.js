/**
 * user.controller.js
 */

const userService = require('../services/user.service');

async function getProfile(req, res, next) {
    try {
        const user = await userService.getProfile(req.user.userId);
        res.status(200).json({ success: true, data: user, message: 'Lấy hồ sơ thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updateProfile(req, res, next) {
    try {
        const updated = await userService.updateProfile(req.user.userId, req.body);
        res.status(200).json({ success: true, data: updated, message: 'Cập nhật hồ sơ thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getAddresses(req, res, next) {
    try {
        const addresses = await userService.getAddresses(req.user.userId);
        res.status(200).json({ success: true, data: addresses, message: 'Lấy sổ địa chỉ thành công.' });
    } catch (err) {
        next(err);
    }
}

async function addAddress(req, res, next) {
    try {
        const newAddress = await userService.addAddress(req.user.userId, req.body);
        res.status(201).json({ success: true, data: newAddress, message: 'Thêm địa chỉ thành công.' });
    } catch (err) {
        next(err);
    }
}

async function deleteAddress(req, res, next) {
    try {
        await userService.deleteAddress(req.user.userId, parseInt(req.params.id, 10));
        res.status(200).json({ success: true, data: null, message: 'Xóa địa chỉ thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getPreferences(req, res, next) {
    try {
        const prefs = await userService.getPreferences(req.user.userId);
        res.status(200).json({ success: true, data: prefs, message: 'Lấy sở thích ẩm thực thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updatePreferences(req, res, next) {
    try {
        const prefs = await userService.updatePreferences(req.user.userId, req.body);
        res.status(200).json({ success: true, data: prefs, message: 'Cập nhật sở thích ẩm thực thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getAllUsers(req, res, next) {
    try {
        const users = await userService.getAllUsers(req.query);
        res.status(200).json({ success: true, total: users.length, data: users, message: 'Lấy danh sách người dùng thành công.' });
    } catch (err) {
        next(err);
    }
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
