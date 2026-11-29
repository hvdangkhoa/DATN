/**
 * ai.routes.js
 * Định tuyến các API Trợ lý AI
 */

const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const optionalAuth = require('../middlewares/optional-auth.middleware');

// Gợi ý món ăn thông minh
router.post('/recommend', optionalAuth, aiController.getRecommendations);

// Trò chuyện tư vấn món ăn với AI
router.post('/chat', optionalAuth, aiController.chat);

module.exports = router;
