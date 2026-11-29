const express = require('express');
const router = express.Router();
const menuController = require('../controllers/menu.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

// Public routes cho khách xem thực đơn
router.get('/categories', menuController.getCategories);
router.get('/items', menuController.getMenuItems);
router.get('/items/:id', menuController.getMenuItemById);
router.get('/popular', menuController.getPopularItems);
router.get('/tags', menuController.getTags);

// Quản lý món và danh mục (Admin / Quản lý)
router.post('/categories', verifyToken, authorizeRoles('ADMIN'), menuController.createCategory);
router.put('/categories/:id', verifyToken, authorizeRoles('ADMIN'), menuController.updateCategory);

router.post('/items', verifyToken, authorizeRoles('ADMIN'), menuController.createMenuItem);
router.put('/items/:id', verifyToken, authorizeRoles('ADMIN'), menuController.updateMenuItem);
router.put('/branches/:branchId/items/:itemId', verifyToken, authorizeRoles('ADMIN', 'BRANCH_MANAGER'), menuController.updateBranchMenuItem);

module.exports = router;
