/**
 * branch.controller.js
 */

const branchService = require('../services/branch.service');

async function getAllBranches(req, res, next) {
    try {
        const branches = await branchService.getAllBranches();
        res.status(200).json({ success: true, total: branches.length, data: branches, message: 'Lấy danh sách chi nhánh thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getBranchById(req, res, next) {
    try {
        const branch = await branchService.getBranchById(parseInt(req.params.id, 10));
        if (!branch) {
            return res.status(404).json({ success: false, data: null, message: 'Không tìm thấy chi nhánh.' });
        }
        res.status(200).json({ success: true, data: branch, message: 'Lấy thông tin chi nhánh thành công.' });
    } catch (err) {
        next(err);
    }
}

async function createBranch(req, res, next) {
    try {
        const branch = await branchService.createBranch(req.body);
        res.status(201).json({ success: true, data: branch, message: 'Tạo chi nhánh mới thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updateBranch(req, res, next) {
    try {
        const updated = await branchService.updateBranch(parseInt(req.params.id, 10), req.body);
        res.status(200).json({ success: true, data: updated, message: 'Cập nhật chi nhánh thành công.' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllBranches,
    getBranchById,
    createBranch,
    updateBranch,
};
