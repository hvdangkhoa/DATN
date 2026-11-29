/**
 * index.js
 * Định tuyến toàn bộ API của hệ thống
 */

const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const branchRoutes = require('./branch.routes');
const menuRoutes = require('./menu.routes');
const cartRoutes = require('./cart.routes');
const orderRoutes = require('./order.routes');
const deliveryRoutes = require('./delivery.routes');
const statsRoutes = require('./stats.routes');
const aiRoutes = require('./ai.routes');

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/branches', branchRoutes);
router.use('/menu', menuRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/stats', statsRoutes);
router.use('/ai', aiRoutes);

module.exports = router;
