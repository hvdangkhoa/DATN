const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

// Các route cá nhân của user đang đăng nhập
router.get('/profile', verifyToken, userController.getProfile);
router.put('/profile', verifyToken, userController.updateProfile);

router.get('/addresses', verifyToken, userController.getAddresses);
router.post('/addresses', verifyToken, userController.addAddress);
router.delete('/addresses/:id', verifyToken, userController.deleteAddress);

router.get('/preferences', verifyToken, userController.getPreferences);
router.put('/preferences', verifyToken, userController.updatePreferences);

// Route quản trị viên / quản lý chi nhánh
router.get('/all', verifyToken, authorizeRoles('ADMIN', 'BRANCH_MANAGER'), userController.getAllUsers);

module.exports = router;
