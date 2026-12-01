/**
 * auth.controller.js
 */

const authService = require('../services/auth.service');

async function login(req, res, next) {
    try {
        const { email, password } = req.body;
        const result = await authService.login(email, password);
        res.status(200).json({
            success: true,
            data: result,
            message: 'Đăng nhập thành công.',
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            data: null,
            message: err.message,
        });
    }
}

async function register(req, res, next) {
    try {
        const result = await authService.register(req.body);
        res.status(201).json({
            success: true,
            data: result,
            message: 'Đăng ký tài khoản thành công.',
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            data: null,
            message: err.message,
        });
    }
}

async function socialLogin(req, res, next) {
    try {
        const result = await authService.socialLogin(req.body);
        res.status(200).json({
            success: true,
            data: result,
            message: `Đăng nhập bằng tài khoản ${result.provider} thành công.`,
        });
    } catch (err) {
        res.status(400).json({
            success: false,
            data: null,
            message: err.message,
        });
    }
}

async function getMe(req, res, next) {
    try {
        res.status(200).json({
            success: true,
            data: req.user,
            message: 'Lấy thông tin tài khoản thành công.',
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    login,
    register,
    socialLogin,
    getMe,
};
