/**
 * stats.controller.js
 */

const statsService = require('../services/stats.service');

async function getDashboardOverview(req, res, next) {
    try {
        const branchId = req.query.branchId ? parseInt(req.query.branchId, 10) : req.user.branchId;
        const stats = await statsService.getDashboardOverview(branchId);
        res.status(200).json({ success: true, data: stats, message: 'Lấy dữ liệu thống kê tổng quan thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getRevenueChart(req, res, next) {
    try {
        const branchId = req.query.branchId ? parseInt(req.query.branchId, 10) : req.user.branchId;
        const days = req.query.days ? parseInt(req.query.days, 10) : 7;
        const chart = await statsService.getRevenueChart(branchId, days);
        res.status(200).json({ success: true, total: chart.length, data: chart, message: 'Lấy biểu đồ doanh thu thành công.' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getDashboardOverview,
    getRevenueChart,
};
