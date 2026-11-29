import React, { useState, useRef, useEffect } from 'react';
import { Bot, Sparkles, Send, X, Plus, Check, Utensils, MessageSquare, Flame, Clock } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';

const QUICK_PROMPTS = [
  '🌱 Gợi ý món chay thanh đạm',
  '🍱 Bữa trưa ngon dưới 55k',
  '🥤 Trà sữa & đồ uống giải khát',
  '🔥 Món ăn cay nồng đậm vị',
  '⚡ Món nấu nhanh dưới 15 phút',
];

const AIChatDrawer = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: 'Xin chào! Em là Trợ lý AI của F&B Chain. Em có thể giúp bạn chọn món ngon chuẩn vị theo sở thích, chế độ ăn (chay, độ cay) hoặc ngân sách. Bạn đang thèm món gì hôm nay?',
      items: [],
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [addedItem, setAddedItem] = useState(null);

  const { addToCart, selectedBranch } = useCart();
  const { user } = useAuth();
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        message: text,
        branchId: selectedBranch?.BranchId || 1,
      });

      if (res.success && res.data) {
        const aiMsg = {
          id: Date.now() + 1,
          sender: 'ai',
          text: res.data.reply,
          items: res.data.suggestedItems || [],
          source: res.data.source,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, aiMsg]);
      }
    } catch (err) {
      const errorMsg = {
        id: Date.now() + 1,
        sender: 'ai',
        text: 'Xin lỗi bạn, trợ lý AI đang bận một chút. Bạn có thể thử lại ngay nhé!',
        items: [],
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPrompt = (prompt) => {
    handleSendMessage(prompt);
  };

  const handleAddToCart = (item) => {
    addToCart(item, 1);
    setAddedItem(item.ItemId);
    setTimeout(() => setAddedItem(null), 1500);
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <>
      {/* Floating Action Button (Nút mở Chatbot AI) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 text-white font-extrabold text-xs shadow-xl shadow-orange-600/30 hover:scale-105 active:scale-95 transition-all group animate-bounce-gentle"
          aria-label="Mở Trợ lý AI"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-yellow-300 rounded-full animate-ping"></span>
          </div>
          <span className="hidden sm:inline">Trợ lý AI chọn món</span>
          <span className="sm:hidden">AI</span>
        </button>
      )}

      {/* AI Chat Drawer / Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-end sm:p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="w-full sm:w-[420px] h-[85vh] sm:h-[600px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-gray-100 animate-slide-up">
            {/* Drawer Header */}
            <div className="p-4 bg-gradient-to-r from-orange-600 to-amber-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-inner">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-black text-sm tracking-wide">F&B AI ASSISTANT</h2>
                    <span className="px-1.5 py-0.2 rounded-md bg-white/20 text-[9px] font-bold">
                      Online
                    </span>
                  </div>
                  <p className="text-[11px] text-orange-100">
                    Trợ lý tư vấn & gợi ý món ăn chuẩn vị
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/20 transition text-white"
                title="Đóng chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/60">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-xs space-y-2 ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-br-xs font-medium'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>

                    {/* Dish Cards in AI response */}
                    {msg.items && msg.items.length > 0 && (
                      <div className="pt-2 space-y-2 border-t border-gray-100">
                        {msg.items.map((item) => (
                          <div
                            key={item.ItemId}
                            className="bg-orange-50/50 border border-orange-100 rounded-xl p-2.5 flex items-center justify-between gap-2 text-gray-800"
                          >
                            <img
                              src={item.ImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'}
                              alt={item.ItemName}
                              className="w-12 h-12 rounded-lg object-cover bg-white shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-xs truncate">{item.ItemName}</p>
                              <p className="font-extrabold text-[11px] text-orange-600">
                                {formatVND(item.EffectivePrice || item.BasePrice)}
                              </p>
                              <div className="flex items-center gap-1.5 text-[9px] text-gray-600 mt-0.5">
                                {item.Calories && <span>🔥 {item.Calories} kcal</span>}
                                {item.IsVegetarian && <span className="text-emerald-600 font-bold">🌱 Chay</span>}
                              </div>
                            </div>

                            <button
                              onClick={() => handleAddToCart(item)}
                              className={`p-2 rounded-xl transition shadow-xs ${
                                addedItem === item.ItemId
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-orange-600 hover:bg-orange-700 text-white'
                              }`}
                              title="Thêm vào giỏ"
                            >
                              {addedItem === item.ItemId ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1 px-1">{msg.time}</span>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 p-3 bg-white rounded-2xl border border-gray-100 text-gray-500 text-xs w-fit">
                  <div className="w-2 h-2 rounded-full bg-orange-500 animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-orange-500 animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-2 h-2 rounded-full bg-orange-500 animate-bounce [animation-delay:-0.3s]"></div>
                  <span className="text-[11px] font-medium text-gray-400 ml-1">Đầu bếp AI đang suy nghĩ...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 bg-white border-t border-gray-100 overflow-x-auto flex gap-1.5 scrollbar-none">
              {QUICK_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickPrompt(prompt)}
                  disabled={loading}
                  className="flex-shrink-0 px-2.5 py-1 rounded-full bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-semibold transition border border-orange-200/50 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-white border-t border-gray-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi AI: 'gợi ý món trưa', 'món không cay'..."
                disabled={loading}
                className="flex-1 px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white transition disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatDrawer;
