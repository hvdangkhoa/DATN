import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Clock, ChevronRight, PackageCheck, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const STATUS_MAP = {
  PENDING: { label: 'Chờ xác nhận', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  CONFIRMED: { label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  PREPARING: { label: 'Bếp đang làm', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  READY: { label: 'Sẵn sàng giao', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  DELIVERING: { label: 'Đang giao hàng', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  COMPLETED: { label: 'Hoàn tất', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  CANCELLED: { label: 'Đã hủy', color: 'bg-red-100 text-red-800 border-red-200' },
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      const fetchOrders = async () => {
        try {
          setLoading(true);
          const res = await api.get('/orders');
          if (res.success && res.data) {
            setOrders(res.data);
          }
        } catch (err) {
          console.error('Failed to load orders:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchOrders();
    }
  }, [isAuthenticated]);

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <ClipboardList className="w-16 h-16 text-gray-300 mx-auto" />
        <h2 className="text-base font-bold text-gray-800">Đăng nhập để xem đơn hàng</h2>
        <Link
          to="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-orange-600 text-white font-bold text-xs"
        >
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-black text-gray-900 flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-orange-600" />
          Lịch Sử Đặt Hàng ({orders.length})
        </h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 bg-gray-100 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 p-8 space-y-3">
          <div className="w-16 h-16 rounded-full bg-orange-50 text-orange-500 mx-auto flex items-center justify-center">
            <ClipboardList className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-gray-800 text-sm">Bạn chưa có đơn hàng nào</h3>
          <p className="text-xs text-gray-500">Hãy chọn món ngon và trải nghiệm dịch vụ giao nhanh nhé!</p>
          <Link
            to="/menu"
            className="inline-block px-5 py-2.5 rounded-xl bg-orange-600 text-white text-xs font-bold"
          >
            Đặt món ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const st = STATUS_MAP[order.OrderStatus] || { label: order.OrderStatus, color: 'bg-gray-100 text-gray-800' };
            return (
              <Link
                key={order.OrderId}
                to={`/orders/${order.OrderId}`}
                className="block bg-white rounded-2xl border border-gray-100 p-4 shadow-xs hover:shadow-md hover:border-orange-200 transition group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-gray-900 group-hover:text-orange-600 transition">
                      #{order.OrderCode}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${st.color}`}>
                      {st.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-gray-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDate(order.CreatedAt)}
                  </span>
                </div>

                <div className="text-xs text-gray-600 mb-3 space-y-0.5">
                  <p className="font-medium text-gray-800">{order.BranchName}</p>
                  <p className="text-[11px] text-gray-500 truncate">{order.DeliveryAddress}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span className="text-xs font-medium text-gray-500">
                    {order.ItemCount ? `${order.ItemCount} món` : 'Đơn hàng'} • {order.PaymentMethod}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="font-extrabold text-sm text-orange-600">{formatVND(order.TotalAmount)}</span>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-0.5 transition" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Orders;
