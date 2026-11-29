const express = require('express');
const router = express.Router();
const statsController = require('../controllers/stats.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken);
router.use(authorizeRoles('ADMIN', 'BRANCH_MANAGER'));

router.get('/overview', statsController.getDashboardOverview);
router.get('/revenue-chart', statsController.getRevenueChart);

module.exports = router;
