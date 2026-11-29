const express = require('express');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken);

// Khách hàng & các vai trò tra cứu đơn
router.post('/', orderController.createOrder);
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderById);
router.post('/:id/cancel', orderController.cancelOrder);

// Nhân viên, Quản lý, Shipper, Admin cập nhật trạng thái
router.put('/:id/status', authorizeRoles('ADMIN', 'BRANCH_MANAGER', 'STAFF', 'SHIPPER'), orderController.updateOrderStatus);

module.exports = router;
