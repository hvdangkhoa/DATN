import React, { useState, useEffect } from 'react';
import { ChefHat, Clock, CheckCircle2, AlertCircle, RefreshCw, Filter, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'PREPARING', label: 'Đang nấu/pha chế' },
  { key: 'READY', label: 'Sẵn sàng giao' },
];

const StaffOrders = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await api.get('/orders');
      if (res.success && res.data) {
        setOrders(res.data);
      }
    } catch (err) {
      console.error('Failed to load orders for staff:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    // Tự động làm mới mỗi 15 giây
    const interval = setInterval(fetchOrders, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      setUpdatingId(orderId);
      const res = await api.put(`/orders/${orderId}/status`, { status: newStatus });
      if (res.success) {
        await fetchOrders();
      }
    } catch (err) {
      alert('Không thể cập nhật trạng thái: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'ALL') return true;
    return o.OrderStatus === activeTab;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black text-lg text-gray-900">Màn hình Xử lý Đơn Hàng (Bếp & Quầy)</h1>
            <p className="text-xs text-gray-500">
              Nhân viên: <strong className="text-gray-800">{user?.FullName}</strong> • Chi nhánh đang làm việc
            </p>
          </div>
        </div>

        <button
          onClick={fetchOrders}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {TABS.map((tab) => {
          const count =
            tab.key === 'ALL'
              ? orders.length
              : orders.filter((o) => o.OrderStatus === tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  activeTab === tab.key ? 'bg-amber-800/40 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders List */}
      {loading && orders.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 bg-gray-100 rounded-3xl animate-pulse"></div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center text-gray-400">
          <p className="text-sm font-semibold">Hiện không có đơn hàng nào ở trạng thái này</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOrders.map((order) => (
            <div
              key={order.OrderId}
              className="bg-white rounded-3xl border border-gray-200 p-5 shadow-xs space-y-3.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                  <span className="font-mono font-black text-sm text-gray-900">
                    #{order.OrderCode}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                      order.OrderStatus === 'PENDING'
                        ? 'bg-yellow-100 text-yellow-800'
                        : order.OrderStatus === 'CONFIRMED'
                        ? 'bg-blue-100 text-blue-800'
                        : order.OrderStatus === 'PREPARING'
                        ? 'bg-amber-100 text-amber-800'
                        : order.OrderStatus === 'READY'
                        ? 'bg-purple-100 text-purple-800'
                        : order.OrderStatus === 'DELIVERING'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {order.OrderStatus}
                  </span>
                </div>

                <div className="py-2 text-xs space-y-1">
                  <p className="text-gray-700">
                    Khách: <strong>{order.RecipientName}</strong> ({order.RecipientPhone})
                  </p>
                  <p className="text-gray-500 text-[11px] truncate">Địa chỉ: {order.DeliveryAddress}</p>
                  {order.Note && (
                    <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-[11px]">
                      ⚠️ Ghi chú: {order.Note}
                    </div>
                  )}
                </div>

                <div className="text-xs font-black text-orange-600 flex justify-between pt-1">
                  <span>Tổng tiền:</span>
                  <span>{formatVND(order.TotalAmount)}</span>
                </div>
              </div>

              {/* Action Buttons depending on status */}
              <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                {order.OrderStatus === 'PENDING' && (
                  <button
                    onClick={() => handleUpdateStatus(order.OrderId, 'CONFIRMED')}
                    disabled={updatingId === order.OrderId}
                    className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition"
                  >
                    Xác nhận đơn
                  </button>
                )}

                {order.OrderStatus === 'CONFIRMED' && (
                  <button
                    onClick={() => handleUpdateStatus(order.OrderId, 'PREPARING')}
                    disabled={updatingId === order.OrderId}
                    className="flex-1 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition"
                  >
                    Bắt đầu nấu món
                  </button>
                )}

                {order.OrderStatus === 'PREPARING' && (
                  <button
                    onClick={() => handleUpdateStatus(order.OrderId, 'READY')}
                    disabled={updatingId === order.OrderId}
                    className="flex-1 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition"
                  >
                    Món đã xong (Sẵn sàng giao)
                  </button>
                )}

                {order.OrderStatus === 'READY' && (
                  <div className="text-xs text-purple-700 font-bold bg-purple-50 p-2 rounded-xl w-full text-center">
                    Đang chờ shipper nhận đơn...
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StaffOrders;
