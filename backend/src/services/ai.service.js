/**
 * ai.service.js
 * Dịch vụ Trợ lý AI và Gợi ý món ăn thông minh cho chuỗi nhà hàng F&B
 * Hỗ trợ Google Gemini API, OpenAI API và Chế độ Fallback thông minh (Heuristic Rule-Based)
 */

const { getPool, sql } = require('../config/database');

class AIService {
  /**
   * Lấy ngữ cảnh khách hàng: Sở thích, tiền sử dị ứng, các món đặt gần đây
   */
  async getCustomerContext(userId) {
    if (!userId) {
      return {
        preferences: null,
        recentItems: [],
      };
    }

    try {
      const pool = getPool();
      // 1. Lấy sở thích
      const prefResult = await pool.request()
        .input('userId', sql.Int, userId)
        .query(`
          SELECT IsVegetarian, MaxSpicyLevel, Notes 
          FROM CustomerPreferences 
          WHERE UserId = @userId
        `);

      // 2. Lấy 5 món đặt gần nhất
      const historyResult = await pool.request()
        .input('userId', sql.Int, userId)
        .query(`
          SELECT TOP 5 mi.ItemId, mi.ItemName, mi.BasePrice, c.CategoryName
          FROM OrderItems oi
          JOIN Orders o ON oi.OrderId = o.OrderId
          JOIN MenuItems mi ON oi.ItemId = mi.ItemId
          JOIN Categories c ON mi.CategoryId = c.CategoryId
          WHERE o.CustomerId = @userId
          ORDER BY o.CreatedAt DESC
        `);

      return {
        preferences: prefResult.recordset[0] || null,
        recentItems: historyResult.recordset || [],
      };
    } catch (err) {
      console.warn('Lỗi khi tải context khách hàng cho AI:', err.message);
      return { preferences: null, recentItems: [] };
    }
  }

  /**
   * Lấy danh sách thực đơn hiện có tại chi nhánh
   */
  async getBranchMenu(branchId = 1) {
    const pool = getPool();
    const result = await pool.request()
      .input('branchId', sql.Int, branchId)
      .query(`
        SELECT 
          mi.ItemId, 
          mi.ItemName, 
          mi.Description, 
          mi.BasePrice,
          ISNULL(bmi.PriceOverride, mi.BasePrice) AS EffectivePrice,
          mi.Calories, 
          mi.SpicyLevel, 
          mi.IsVegetarian, 
          mi.PrepTimeMinutes, 
          mi.ImageUrl,
          c.CategoryName,
          ISNULL(bmi.IsAvailable, 1) AS IsAvailable
        FROM MenuItems mi
        JOIN Categories c ON mi.CategoryId = c.CategoryId
        LEFT JOIN BranchMenuItems bmi ON mi.ItemId = bmi.ItemId AND bmi.BranchId = @branchId
        WHERE mi.IsActive = 1 AND ISNULL(bmi.IsAvailable, 1) = 1
        ORDER BY c.DisplayOrder, mi.ItemName
      `);
    return result.recordset || [];
  }

  /**
   * Xác định ngữ cảnh buổi trong ngày (Sáng, Trưa, Xế chiều, Tối)
   */
  getTimeContext() {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 11) {
      return { period: 'MORNING', label: 'Bữa sáng', hint: 'điểm tâm nhẹ, phở, cà phê, nước giải khát năng lượng' };
    } else if (hour >= 11 && hour < 14) {
      return { period: 'NOON', label: 'Bữa trưa', hint: 'món cơm đầy đặn, món chính no lâu, canh thanh mát' };
    } else if (hour >= 14 && hour < 17) {
      return { period: 'AFTERNOON', label: 'Buổi xế chiều', hint: 'trà sữa, cà phê, món ăn nhẹ, tráng miệng' };
    } else {
      return { period: 'EVENING', label: 'Bữa tối', hint: 'món ăn gia đình ấm cúng, lẩu, món no, thức uống thư giãn' };
    }
  }

  /**
   * Gợi ý món ăn thông minh theo sở thích và thời điểm
   */
  async getSmartRecommendations({ userId = null, branchId = 1 }) {
    const [customerCtx, menu] = await Promise.all([
      this.getCustomerContext(userId),
      this.getBranchMenu(branchId),
    ]);

    const timeCtx = this.getTimeContext();
    const prefs = customerCtx.preferences;

    // Lọc các món phù hợp với sở thích
    let candidateItems = menu.filter((item) => {
      // Nếu khách ăn chay, chỉ gợi ý món chay
      if (prefs?.IsVegetarian && !item.IsVegetarian) {
        return false;
      }
      // Giới hạn độ cay
      if (prefs?.MaxSpicyLevel !== null && prefs?.MaxSpicyLevel !== undefined) {
        if (item.SpicyLevel > prefs.MaxSpicyLevel) return false;
      }
      return true;
    });

    if (candidateItems.length === 0) {
      candidateItems = menu; // fallback nếu bộ lọc quá hẹp
    }

    // Chấm điểm ưu tiên (Heuristic Scoring)
    const scored = candidateItems.map((item) => {
      let score = Math.random() * 2; // base randomness

      // Ưu tiên theo bữa ăn trong ngày
      const cat = (item.CategoryName || '').toLowerCase();
      const name = (item.ItemName || '').toLowerCase();

      if (timeCtx.period === 'MORNING') {
        if (cat.includes('sáng') || cat.includes('phở') || name.includes('cà phê') || name.includes('bánh mì')) score += 5;
      } else if (timeCtx.period === 'NOON') {
        if (cat.includes('cơm') || cat.includes('món chính') || name.includes('bò') || name.includes('gà')) score += 5;
      } else if (timeCtx.period === 'AFTERNOON') {
        if (cat.includes('đồ uống') || cat.includes('tráng miệng') || cat.includes('khai vị') || name.includes('trà')) score += 5;
      } else if (timeCtx.period === 'EVENING') {
        if (cat.includes('món chính') || cat.includes('lẩu') || name.includes('sườn') || name.includes('hải sản')) score += 4;
      }

      // Ưu tiên nếu khách từng đặt và thích
      const orderedBefore = customerCtx.recentItems.some((r) => r.ItemId === item.ItemId);
      if (orderedBefore) {
        score += 2; // Thân quen
      }

      return { ...item, score };
    });

    // Sắp xếp điểm cao nhất và lấy top 4 món
    scored.sort((a, b) => b.score - a.score);
    const topRecommendations = scored.slice(0, 4);

    let reason = `Gợi ý phù hợp cho ${timeCtx.label.toLowerCase()}`;
    if (prefs?.IsVegetarian) reason += ' • Thực đơn thuần chay';
    if (prefs?.MaxSpicyLevel === 0) reason += ' • Không cay';

    return {
      timeContext: timeCtx,
      userPreferences: prefs,
      reason,
      recommendations: topRecommendations,
    };
  }

  /**
   * Trợ lý Chatbot AI tư vấn và trò chuyện chọn món
   */
  async chatWithAI({ userId = null, branchId = 1, message, conversationHistory = [] }) {
    const [customerCtx, menu] = await Promise.all([
      this.getCustomerContext(userId),
      this.getBranchMenu(branchId),
    ]);

    const timeCtx = this.getTimeContext();
    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    const isRealApiKey = apiKey && apiKey !== 'your_gemini_api_key_here';

    // 1. Nếu có API Key của Gemini, gọi Gemini LLM
    if (isRealApiKey && process.env.GEMINI_API_KEY) {
      try {
        const aiResponse = await this.callGeminiAPI({
          message,
          conversationHistory,
          customerCtx,
          menu,
          timeCtx,
        });
        if (aiResponse) return aiResponse;
      } catch (err) {
        console.warn('Lỗi gọi Gemini API, chuyển sang Rule-based AI Engine:', err.message);
      }
    }

    // 2. Chế độ Fallback thông minh: Heuristic Rule-Based Natural Language Engine
    return this.ruleBasedChatEngine({
      message,
      customerCtx,
      menu,
      timeCtx,
    });
  }

  /**
   * Gọi Google Gemini API
   */
  async callGeminiAPI({ message, conversationHistory, customerCtx, menu, timeCtx }) {
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    // Tạo tóm tắt thực đơn rút gọn để gửi cho LLM
    const menuSummary = menu.slice(0, 30).map((m) => ({
      id: m.ItemId,
      name: m.ItemName,
      price: m.EffectivePrice,
      calories: m.Calories,
      spicy: m.SpicyLevel,
      veg: m.IsVegetarian ? 'Chay' : 'Mặn',
      cat: m.CategoryName,
    }));

    const systemInstruction = `Bạn là Trợ lý Đầu Bếp AI thông minh của chuỗi nhà hàng F&B Chain.
Nhiệm vụ của bạn:
- Tư vấn nhiệt tình, lịch sự, thân thiện bằng tiếng Việt.
- Giúp khách hàng chọn món ăn phù hợp với sở thích, ngân sách, chế độ ăn (chay, không cay, calo...).
- CHỈ gợi ý các món có trong danh sách thực đơn bên dưới.
- Hiện tại là: ${timeCtx.label}.
${customerCtx.preferences ? `Sở thích khách hàng: Ăn chay: ${customerCtx.preferences.IsVegetarian ? 'Có' : 'Không'}, Mức cay tối đa: ${customerCtx.preferences.MaxSpicyLevel}, Ghi chú: ${customerCtx.preferences.Notes || 'Không'}` : ''}
Thực đơn nhà hàng: ${JSON.stringify(menuSummary)}

Định dạng trả lời: Trả lời tự nhiên, thân thiện. Nếu có gợi ý món cụ thể, hãy nhắc đến tên món kèm giá và ở dòng cuối cùng hãy kèm theo cú pháp: [ITEMS: id1, id2] để hệ thống hiển thị thẻ món ăn cho khách.`;

    const contents = [
      {
        role: 'user',
        parts: [{ text: `${systemInstruction}\n\nKhách hàng hỏi: "${message}"` }],
      },
    ];

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Trích xuất item IDs từ cú pháp [ITEMS: 1, 2]
    const itemMatch = rawText.match(/\[ITEMS:\s*([0-9,\s]+)\]/i);
    let suggestedIds = [];
    let cleanReply = rawText;

    if (itemMatch) {
      suggestedIds = itemMatch[1]
        .split(',')
        .map((s) => parseInt(s.trim(), 10))
        .filter((n) => !isNaN(n));
      cleanReply = rawText.replace(/\[ITEMS:\s*[0-9,\s]+\]/i, '').trim();
    }

    const suggestedItems = menu.filter((m) => suggestedIds.includes(m.ItemId));

    return {
      reply: cleanReply,
      suggestedItems: suggestedItems.slice(0, 4),
      source: 'Gemini AI',
    };
  }

  /**
   * Rule-Based AI Engine: Bộ xử lý ngôn ngữ tự nhiên thông minh cho F&B (Chạy offline / Fallback)
   */
  ruleBasedChatEngine({ message, customerCtx, menu, timeCtx }) {
    const text = (message || '').toLowerCase();
    const prefs = customerCtx.preferences;

    let matchedItems = [];
    let reply = '';

    // Phân tích ý định người dùng (Intent Recognition)
    const isVegIntent = text.includes('chay') || text.includes('rau') || text.includes('thanh đạm') || prefs?.IsVegetarian;
    const isNoSpicyIntent = text.includes('không cay') || text.includes('ít cay') || prefs?.MaxSpicyLevel === 0;
    const isSpicyIntent = text.includes('cay') && !isNoSpicyIntent;
    const isUnder50k = text.includes('50k') || text.includes('50.000') || text.includes('rẻ') || text.includes('tiết kiệm');
    const isDrinkIntent = text.includes('uống') || text.includes('nước') || text.includes('trà') || text.includes('cà phê') || text.includes('giải khát');
    const isLunchIntent = text.includes('trưa') || text.includes('cơm') || timeCtx.period === 'NOON';
    const isBreakfastIntent = text.includes('sáng') || text.includes('điểm tâm') || timeCtx.period === 'MORNING';

    // 1. Trường hợp hỏi món chay
    if (isVegIntent) {
      matchedItems = menu.filter((m) => m.IsVegetarian);
      reply = `Dạ chào bạn! Để có bữa ăn thanh đạm, lành mạnh và giàu dưỡng chất, F&B Chain xin gợi ý bạn những món chay tươi ngon đặc sắc nhất hôm nay:`;
    }
    // 2. Trường hợp hỏi đồ uống / giải khát
    else if (isDrinkIntent) {
      matchedItems = menu.filter((m) => m.CategoryName?.toLowerCase().includes('uống') || m.CategoryName?.toLowerCase().includes('cà phê'));
      reply = `Bạn đang tìm thức uống giải khát hoặc nạp năng lượng? Mời bạn tham khảo những loại đồ uống được yêu thích nhất của quán nhé:`;
    }
    // 3. Trường hợp hỏi món giá rẻ / dưới 50k
    else if (isUnder50k) {
      matchedItems = menu.filter((m) => m.EffectivePrice <= 55000);
      reply = `F&B Chain có rất nhiều lựa chọn món ngon vừa túi tiền dưới 55.000đ dành cho bạn nè:`;
    }
    // 4. Bữa sáng
    else if (isBreakfastIntent) {
      matchedItems = menu.filter(
        (m) =>
          m.CategoryName?.toLowerCase().includes('sáng') ||
          m.ItemName.toLowerCase().includes('phở') ||
          m.ItemName.toLowerCase().includes('bánh mì')
      );
      reply = `Chào buổi sáng! Bắt đầu ngày mới thật tỉnh táo và đầy hứng khởi với các món điểm tâm & cà phê thơm lừng sau đây nhé:`;
    }
    // 5. Bữa trưa / Cơm no
    else if (isLunchIntent) {
      matchedItems = menu.filter(
        (m) =>
          m.CategoryName?.toLowerCase().includes('cơm') ||
          m.CategoryName?.toLowerCase().includes('món chính')
      );
      reply = `Bữa trưa là thời điểm cần nạp năng lượng đầy đủ! Đầu bếp F&B gợi ý bạn các món cơm & món mặn chuẩn vị, no lâu và đủ chất:`;
    }
    // 6. Gợi ý tổng quát theo sở thích & thời điểm
    else {
      matchedItems = menu.filter((m) => {
        if (prefs?.IsVegetarian && !m.IsVegetarian) return false;
        if (isNoSpicyIntent && m.SpicyLevel > 0) return false;
        return true;
      });
      reply = `Dạ chào bạn! Dựa trên sở thích của bạn và thời điểm ${timeCtx.label.toLowerCase()}, F&B Chain xin đề xuất các món ăn hấp dẫn nhất đang sẵn sàng phục vụ tại quán:`;
    }

    // Nếu không khớp món nào, lấy 4 món đầu tiên
    if (matchedItems.length === 0) {
      matchedItems = menu;
    }

    // Lấy tối đa 3-4 món tiêu biểu
    const finalItems = matchedItems.slice(0, 3);

    return {
      reply,
      suggestedItems: finalItems,
      source: 'F&B Rule-Based AI Engine',
    };
  }
}

module.exports = new AIService();
