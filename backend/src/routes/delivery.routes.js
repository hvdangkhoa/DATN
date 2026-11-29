const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/delivery.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken);

// Shipper xem đơn giao của mình và cập nhật tiến độ
router.get('/my-deliveries', authorizeRoles('SHIPPER', 'ADMIN'), deliveryController.getMyDeliveries);
router.put('/:id/progress', authorizeRoles('SHIPPER', 'ADMIN'), deliveryController.updateDeliveryProgress);

// Xem đơn hàng cần giao và nhận đơn / điều phối shipper (Shipper, Nhân viên, Quản lý, Admin)
router.get('/available', authorizeRoles('ADMIN', 'BRANCH_MANAGER', 'STAFF', 'SHIPPER'), deliveryController.getAvailableDeliveries);
router.post('/assign', authorizeRoles('ADMIN', 'BRANCH_MANAGER', 'STAFF', 'SHIPPER'), deliveryController.assignShipper);

module.exports = router;
