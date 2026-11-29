/**
 * menu.controller.js
 */

const menuService = require('../services/menu.service');

async function getCategories(req, res, next) {
    try {
        const categories = await menuService.getCategories();
        res.status(200).json({ success: true, total: categories.length, data: categories, message: 'Lấy danh mục thành công.' });
    } catch (err) {
        next(err);
    }
}

async function createCategory(req, res, next) {
    try {
        const category = await menuService.createCategory(req.body);
        res.status(201).json({ success: true, data: category, message: 'Tạo danh mục thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updateCategory(req, res, next) {
    try {
        const category = await menuService.updateCategory(parseInt(req.params.id, 10), req.body);
        res.status(200).json({ success: true, data: category, message: 'Cập nhật danh mục thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getMenuItems(req, res, next) {
    try {
        const items = await menuService.getMenuItems(req.query);
        res.status(200).json({ success: true, total: items.length, data: items, message: 'Lấy danh sách món ăn thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getMenuItemById(req, res, next) {
    try {
        const branchId = req.query.branchId ? parseInt(req.query.branchId, 10) : 1;
        const item = await menuService.getMenuItemById(parseInt(req.params.id, 10), branchId);
        if (!item) {
            return res.status(404).json({ success: false, data: null, message: 'Không tìm thấy món ăn.' });
        }
        res.status(200).json({ success: true, data: item, message: 'Lấy thông tin món ăn thành công.' });
    } catch (err) {
        next(err);
    }
}

async function createMenuItem(req, res, next) {
    try {
        const newItem = await menuService.createMenuItem(req.body);
        res.status(201).json({ success: true, data: newItem, message: 'Thêm món ăn mới thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updateMenuItem(req, res, next) {
    try {
        const updated = await menuService.updateMenuItem(parseInt(req.params.id, 10), req.body);
        res.status(200).json({ success: true, data: updated, message: 'Cập nhật món ăn thành công.' });
    } catch (err) {
        next(err);
    }
}

async function updateBranchMenuItem(req, res, next) {
    try {
        const { branchId, itemId } = req.params;
        const updated = await menuService.updateBranchMenuItem(parseInt(branchId, 10), parseInt(itemId, 10), req.body);
        res.status(200).json({ success: true, data: updated, message: 'Cập nhật món theo chi nhánh thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getPopularItems(req, res, next) {
    try {
        const limit = req.query.limit ? parseInt(req.query.limit, 10) : 10;
        const popular = await menuService.getPopularItems(limit);
        res.status(200).json({ success: true, total: popular.length, data: popular, message: 'Lấy món bán chạy thành công.' });
    } catch (err) {
        next(err);
    }
}

async function getTags(req, res, next) {
    try {
        const tags = await menuService.getTags();
        res.status(200).json({ success: true, total: tags.length, data: tags, message: 'Lấy danh sách thẻ thành công.' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    getMenuItems,
    getMenuItemById,
    createMenuItem,
    updateMenuItem,
    updateBranchMenuItem,
    getPopularItems,
    getTags,
};
