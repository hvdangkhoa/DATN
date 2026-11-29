import React, { useState, useEffect } from 'react';
import { Utensils, CheckCircle, XCircle, Search, Save, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const ManagerMenu = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [branchId, setBranchId] = useState(1);
  const [updatingItemId, setUpdatingItemId] = useState(null);

  const fetchBranchMenu = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/menu/items?branchId=${branchId}`);
      if (res.success && res.data) {
        setItems(res.data);
      }
    } catch (err) {
      console.error('Failed to load branch menu:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranchMenu();
  }, [branchId]);

  const handleToggleAvailable = (itemId) => {
    setItems((prev) =>
      prev.map((it) => (it.ItemId === itemId ? { ...it, IsAvailable: !it.IsAvailable } : it))
    );
  };

  const handlePriceChange = (itemId, val) => {
    const num = Number(val) || 0;
    setItems((prev) =>
      prev.map((it) => (it.ItemId === itemId ? { ...it, PriceOverride: num } : it))
    );
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const filteredItems = items.filter((it) =>
    it.ItemName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
            <Utensils className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black text-lg text-gray-900">Quản Lý Thực Đơn & Tồn Kho Chi Nhánh</h1>
            <p className="text-xs text-gray-500">
              Quản lý: <strong className="text-gray-800">{user?.FullName}</strong> • Bật/tắt món còn bán hoặc tạm hết
            </p>
          </div>
        </div>

        {/* Branch Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-600">Chi nhánh:</span>
          <select
            value={branchId}
            onChange={(e) => setBranchId(Number(e.target.value))}
            className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-gray-800 focus:ring-2 focus:ring-blue-500"
          >
            <option value={1}>CN1 - Bến Nghé, Quận 1</option>
            <option value={2}>CN2 - Phường 2, Tân Bình</option>
            <option value={3}>CN3 - Thảo Điền, TP. Thủ Đức</option>
          </select>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-4 top-3.5" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm kiếm món trong thực đơn chi nhánh..."
          className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs focus:ring-2 focus:ring-blue-500 shadow-xs"
        />
      </div>

      {/* Items Table / Cards */}
      <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/80 text-gray-500 font-bold border-b border-gray-100">
              <tr>
                <th className="p-4">Món ăn</th>
                <th className="p-4">Danh mục</th>
                <th className="p-4">Giá gốc</th>
                <th className="p-4">Giá chi nhánh</th>
                <th className="p-4 text-center">Trạng thái bán</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredItems.map((item) => (
                <tr key={item.ItemId} className="hover:bg-gray-50/60 transition">
                  <td className="p-4 flex items-center gap-3">
                    <img
                      src={item.ImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'}
                      alt={item.ItemName}
                      className="w-10 h-10 rounded-xl object-cover bg-orange-50 shrink-0"
                    />
                    <div>
                      <p className="font-bold text-gray-800">{item.ItemName}</p>
                      {item.IsVegetarian && (
                        <span className="text-[10px] text-emerald-600 font-bold">🌱 Chay</span>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-gray-600 font-medium">{item.CategoryName}</td>
                  <td className="p-4 font-bold text-gray-700">{formatVND(item.BasePrice)}</td>
                  <td className="p-4">
                    <span className="font-extrabold text-blue-600">
                      {formatVND(item.PriceOverride || item.BasePrice)}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleToggleAvailable(item.ItemId)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold text-[11px] transition ${
                        item.IsAvailable !== false
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}
                    >
                      {item.IsAvailable !== false ? (
                        <>
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Đang phục vụ</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Tạm hết</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ManagerMenu;
