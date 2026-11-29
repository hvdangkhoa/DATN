import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Flame, Clock, Plus, Check, Filter, Utensils } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../contexts/CartContext';

const Menu = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCatParam = searchParams.get('category');

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(selectedCatParam ? Number(selectedCatParam) : null);
  const [onlyVegetarian, setOnlyVegetarian] = useState(false);
  const [addedItem, setAddedItem] = useState(null);

  const { addToCart, selectedBranch } = useCart();

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        setLoading(true);
        const [catRes, itemsRes] = await Promise.all([
          api.get('/menu/categories'),
          api.get(`/menu/items?branchId=${selectedBranch?.BranchId || 1}`),
        ]);
        if (catRes.success) setCategories(catRes.data);
        if (itemsRes.success) setItems(itemsRes.data);
      } catch (err) {
        console.error('Failed to load menu:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, [selectedBranch]);

  useEffect(() => {
    if (selectedCatParam) {
      setSelectedCategory(Number(selectedCatParam));
    }
  }, [selectedCatParam]);

  const handleAddToCart = (item) => {
    addToCart(item, 1);
    setAddedItem(item.ItemId);
    setTimeout(() => setAddedItem(null), 1500);
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  // Lọc món ăn theo danh mục, từ khóa tìm kiếm và tùy chọn ăn chay
  const filteredItems = items.filter((item) => {
    if (selectedCategory && item.CategoryId !== selectedCategory) return false;
    if (onlyVegetarian && !item.IsVegetarian) return false;
    if (searchTerm.trim()) {
      const matchName = item.ItemName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDesc = item.Description?.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchName && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 space-y-5">
      {/* Search & Filters */}
      <div className="space-y-3">
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm kiếm món ăn, đồ uống yêu thích..."
            className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-xs"
          />
        </div>

        {/* Categories Bar & Vegetarian Toggle */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => {
              setSelectedCategory(null);
              setSearchParams({});
            }}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              selectedCategory === null
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Tất cả
          </button>

          {categories.map((c) => (
            <button
              key={c.CategoryId}
              onClick={() => {
                setSelectedCategory(c.CategoryId);
                setSearchParams({ category: c.CategoryId });
              }}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                selectedCategory === c.CategoryId
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {c.CategoryName}
            </button>
          ))}

          {/* Vegetarian Toggle Button */}
          <button
            onClick={() => setOnlyVegetarian(!onlyVegetarian)}
            className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
              onlyVegetarian
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'
            }`}
          >
            <span>🌱 Chỉ món chay</span>
          </button>
        </div>
      </div>

      {/* Menu Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="h-60 bg-gray-100 rounded-3xl animate-pulse"></div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 p-8 space-y-3">
          <div className="w-16 h-16 rounded-full bg-orange-50 text-orange-500 mx-auto flex items-center justify-center">
            <Utensils className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-gray-800 text-base">Không tìm thấy món ăn phù hợp</h3>
          <p className="text-xs text-gray-600">Thử tìm kiếm với từ khóa khác hoặc bỏ bộ lọc</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.ItemId}
              className="bg-white rounded-3xl border border-gray-100 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col group"
            >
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
                {item.SpicyLevel > 0 && (
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-red-600/90 text-white text-[10px] font-bold flex items-center">
                    {'🌶️'.repeat(item.SpicyLevel)}
                  </span>
                )}
                {item.PrepTimeMinutes && (
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {item.PrepTimeMinutes}p
                  </span>
                )}
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <h3 className="font-bold text-xs sm:text-sm text-gray-900 line-clamp-1 group-hover:text-orange-600 transition">
                    {item.ItemName}
                  </h3>
                  <p className="text-[11px] text-gray-600 line-clamp-2 mt-0.5">
                    {item.Description || 'Món ăn chuẩn vị F&B'}
                  </p>
                  {item.Calories && (
                    <span className="inline-block mt-1 text-[10px] text-gray-600 font-medium">
                      🔥 {item.Calories} kcal
                    </span>
                  )}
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
    </div>
  );
};

export default Menu;
