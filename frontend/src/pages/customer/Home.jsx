import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Flame, Sparkles, Clock, Plus, Check, ArrowRight, Bot, ShieldCheck, Heart } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../contexts/CartContext';

const Home = () => {
  const [categories, setCategories] = useState([]);
  const [popularItems, setPopularItems] = useState([]);
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingAi, setLoadingAi] = useState(true);
  const [addedItem, setAddedItem] = useState(null);
  const { addToCart, selectedBranch } = useCart();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [catRes, popRes] = await Promise.all([
          api.get('/menu/categories'),
          api.get(`/menu/popular?branchId=${selectedBranch?.BranchId || 1}`),
        ]);
        if (catRes.success) setCategories(catRes.data);
        if (popRes.success) setPopularItems(popRes.data);
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedBranch]);

  useEffect(() => {
    const fetchAIRecommendations = async () => {
      try {
        setLoadingAi(true);
        const res = await api.post('/ai/recommend', {
          branchId: selectedBranch?.BranchId || 1,
        });
        if (res.success && res.data) {
          setAiData(res.data);
        }
      } catch (err) {
        console.warn('Could not load AI recommendations:', err.message);
      } finally {
        setLoadingAi(false);
      }
    };
    fetchAIRecommendations();
  }, [selectedBranch]);

  const handleAddToCart = (item) => {
    addToCart(item, 1);
    setAddedItem(item.ItemId);
    setTimeout(() => setAddedItem(null), 1500);
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 via-amber-600 to-amber-500 text-white p-6 sm:p-10 shadow-xl shadow-orange-600/20">
        <div className="relative z-10 max-w-lg space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
            <span>F&B Giao nhanh 20-30 phút</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Thưởng Thức Hương Vị Đỉnh Cao Cùng F&B Chain
          </h1>
          <p className="text-xs sm:text-sm text-orange-100 font-medium">
            Món ăn tươi ngon nấu chuẩn vị mỗi ngày từ chuỗi nhà hàng chất lượng hàng đầu.
          </p>
          <div className="pt-2 flex items-center gap-3">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-orange-600 font-extrabold text-xs sm:text-sm shadow-md hover:bg-orange-50 transition transform active:scale-95"
            >
              <span>Xem Thực Đơn</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Decorative Circles */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute right-12 top-0 text-7xl opacity-30 select-none hidden sm:block">🍜</div>
      </div>

      {/* AI Smart Recommendations Section */}
      {aiData?.recommendations && aiData.recommendations.length > 0 && (
        <section className="space-y-3.5 p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-50/80 via-orange-50/50 to-white border border-amber-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/20">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                    Gợi Ý Riêng Cho Bạn
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-extrabold text-[10px] tracking-wide">
                    AI Đề Xuất
                  </span>
                </div>
                <p className="text-[11px] text-gray-600 font-medium mt-0.5">
                  {aiData.reason || 'Dựa trên thời điểm trong ngày và sở thích khẩu vị của bạn'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {aiData.recommendations.map((item) => (
              <div
                key={item.ItemId}
                className="bg-white rounded-2xl border border-amber-100/80 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col justify-between group"
              >
                <div className="relative h-28 bg-orange-50 overflow-hidden">
                  <img
                    src={item.ImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300'}
                    alt={item.ItemName}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    loading="lazy"
                  />
                  {item.IsVegetarian && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[9px] font-bold">
                      🌱 Chay
                    </span>
                  )}
                  {item.SpicyLevel > 0 && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-red-600/90 text-white text-[9px]">
                      {'🌶️'.repeat(item.SpicyLevel)}
                    </span>
                  )}
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between space-y-1.5">
                  <div>
                    <h3 className="font-bold text-xs text-gray-900 line-clamp-1 group-hover:text-orange-600 transition">
                      {item.ItemName}
                    </h3>
                    <p className="text-[10px] text-gray-600 line-clamp-1">
                      {item.CategoryName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="font-extrabold text-xs text-orange-600">
                      {formatVND(item.EffectivePrice || item.BasePrice)}
                    </span>
                    <button
                      onClick={() => handleAddToCart(item)}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center transition shadow-xs ${
                        addedItem === item.ItemId
                          ? 'bg-emerald-600 text-white'
                          : 'bg-orange-600 hover:bg-orange-700 text-white'
                      }`}
                      title="Thêm vào giỏ"
                    >
                      {addedItem === item.ItemId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Categories Horizontal Scroll */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-orange-600" />
            Danh Mục Món Ăn
          </h2>
          <Link to="/menu" className="text-xs font-bold text-orange-600 hover:underline">
            Xem tất cả
          </Link>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => (
            <Link
              key={cat.CategoryId}
              to={`/menu?category=${cat.CategoryId}`}
              className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-2xl shadow-xs hover:border-orange-500 hover:bg-orange-50/50 transition group"
            >
              <span className="text-base">🍲</span>
              <span className="text-xs font-bold text-gray-700 group-hover:text-orange-600 transition">
                {cat.CategoryName}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular / Best Sellers Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-red-100 text-red-600">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-900 leading-none">Món Bán Chạy Nhất</h2>
              <p className="text-[11px] text-gray-600 font-medium mt-0.5">Được yêu thích nhất tại chi nhánh</p>
            </div>
          </div>
          <Link to="/menu" className="text-xs font-bold text-orange-600 hover:underline">
            Xem thêm
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-56 bg-gray-100 rounded-3xl animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {popularItems.map((item) => (
              <div
                key={item.ItemId}
                className="bg-white rounded-3xl border border-gray-100 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col group"
              >
                {/* Image & Badges */}
                <div className="relative h-36 bg-orange-50 overflow-hidden">
                  <img
                    src={item.ImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'}
                    alt={item.ItemName}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    loading="lazy"
                  />
                  {item.IsVegetarian && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-bold">
                      🌱 Chay
                    </span>
                  )}
                  {item.PrepTimeMinutes && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {item.PrepTimeMinutes}p
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-gray-900 line-clamp-1 group-hover:text-orange-600 transition">
                      {item.ItemName}
                    </h3>
                    <p className="text-[11px] text-gray-600 line-clamp-2 mt-0.5">
                      {item.Description || 'Món ăn đậm đà chuẩn vị'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="font-extrabold text-sm sm:text-base text-orange-600">
                      {formatVND(item.BasePrice)}
                    </span>
                    <button
                      onClick={() => handleAddToCart(item)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center transition shadow-sm ${
                        addedItem === item.ItemId
                          ? 'bg-emerald-600 text-white'
                          : 'bg-orange-600 hover:bg-orange-700 text-white active:scale-90'
                      }`}
                      title="Thêm vào giỏ"
                    >
                      {addedItem === item.ItemId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
