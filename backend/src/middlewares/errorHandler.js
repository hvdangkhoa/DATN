/**
 * errorHandler.js
 * Middleware xử lý lỗi tập trung cho toàn bộ ứng dụng Express
 */

function errorHandler(err, req, res, next) {
    console.error(`[Error] ${req.method} ${req.url}:`, err);

    const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Đã có lỗi xảy ra trên máy chủ.',
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
}

module.exports = errorHandler;
