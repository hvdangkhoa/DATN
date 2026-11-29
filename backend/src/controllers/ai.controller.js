/**
 * ai.controller.js
 * Bộ điều khiển cho các tính năng Trợ lý AI và Gợi ý món ăn
 */

const aiService = require('../services/ai.service');

class AIController {
  /**
   * [POST /api/ai/recommend]
   * Lấy danh sách gợi ý món ăn theo sở thích và thời điểm
   */
  async getRecommendations(req, res, next) {
    try {
      const branchId = parseInt(req.body.branchId || req.query.branchId || 1, 10);
      const userId = req.user?.userId || null;

      const result = await aiService.getSmartRecommendations({
        userId,
        branchId,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * [POST /api/ai/chat]
   * Trò chuyện tư vấn với Trợ lý AI
   */
  async chat(req, res, next) {
    try {
      const { message, branchId = 1, conversationHistory = [] } = req.body;

      if (!message || !message.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Tin nhắn không được để trống',
        });
      }

      const userId = req.user?.userId || null;
      const result = await aiService.chatWithAI({
        userId,
        branchId: parseInt(branchId, 10),
        message: message.trim(),
        conversationHistory,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AIController();
