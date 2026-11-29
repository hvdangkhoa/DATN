import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Store,
  CreditCard,
  AlertCircle,
  Truck,
  ChefHat,
  ShoppingBag,
} from 'lucide-react';
import api from '../../services/api';

const ORDER_STEPS = [
  { key: 'PENDING', label: 'Đặt đơn' },
  { key: 'CONFIRMED', label: 'Xác nhận' },
  { key: 'PREPARING', label: 'Bếp làm' },
  { key: 'READY', label: 'Sẵn sàng' },
  { key: 'DELIVERING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Hoàn tất' },
];

const OrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/${id}`);
      if (res.success && res.data) {
        setOrder(res.data);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải thông tin đơn hàng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetail();
  }, [id]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) return;
    try {
      setCancelling(true);
      const res = await api.put(`/orders/${id}/cancel`, { reason: 'Khách hàng yêu cầu hủy đơn' });
      if (res.success) {
        fetchOrderDetail();
      }
    } catch (err) {
      alert(err.message || 'Không thể hủy đơn');
    } finally {
      setCancelling(false);
    }
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const getStepIndex = (status) => {
    if (status === 'CANCELLED') return -1;
    return ORDER_STEPS.findIndex((s) => s.key === status);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
        <div className="h-40 bg-gray-100 rounded-3xl animate-pulse"></div>
        <div className="h-60 bg-gray-100 rounded-3xl animate-pulse"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-base font-bold text-gray-800">Không tìm thấy đơn hàng</h2>
        <Link to="/orders" className="text-xs font-bold text-orange-600 hover:underline">
          Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  const currentStep = getStepIndex(order.OrderStatus);
  const isCancelled = order.OrderStatus === 'CANCELLED';

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-orange-600">
          <ArrowLeft className="w-4 h-4" />
          <span>Danh sách đơn hàng</span>
        </Link>
        <span className="font-mono text-xs font-bold text-gray-500">#{order.OrderCode}</span>
      </div>

      {/* Visual Status Tracker Timeline */}
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs">
        <div className="text-center mb-4">
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold ${
              isCancelled ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
            }`}
          >
            {isCancelled ? 'Đơn hàng đã hủy' : `Trạng thái: ${order.OrderStatus}`}
          </span>
        </div>

        {!isCancelled && (
          <div className="relative flex items-center justify-between max-w-md mx-auto my-2">
            {/* Background connecting bar */}
            <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 -translate-y-1/2 -z-0"></div>
            {/* Active connecting bar */}
            <div
              className="absolute top-1/2 left-0 h-1 bg-orange-500 -translate-y-1/2 -z-0 transition-all duration-500"
              style={{
                width: `${(Math.max(0, currentStep) / (ORDER_STEPS.length - 1)) * 100}%`,
              }}
            ></div>

            {ORDER_STEPS.map((step, idx) => {
              const isPassed = idx <= currentStep;
              const isCurrent = idx === currentStep;
              return (
                <div key={step.key} className="relative z-10 flex flex-col items-center">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all shadow-sm ${
                      isPassed
                        ? 'bg-orange-600 text-white ring-4 ring-orange-100'
                        : 'bg-white text-gray-400 border-2 border-gray-200'
                    }`}
                  >
                    {isPassed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[10px] mt-1.5 font-bold whitespace-nowrap ${
                      isCurrent ? 'text-orange-600' : isPassed ? 'text-gray-800' : 'text-gray-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Items Summary */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-xs space-y-3">
        <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <ShoppingBag className="w-4 h-4 text-orange-600" />
          Chi tiết món ăn ({order.items?.length || 0} món)
        </h2>

        <div className="divide-y divide-gray-100">
          {order.items?.map((item) => (
            <div key={item.OrderItemId} className="py-2.5 flex items-center justify-between text-xs">
              <div className="flex-1">
                <span className="font-bold text-gray-800">
                  {item.Quantity}x {item.ItemName}
                </span>
                {item.Notes && <p className="text-[11px] text-gray-600">Ghi chú: {item.Notes}</p>}
              </div>
              <span className="font-extrabold text-gray-800">{formatVND(item.Subtotal)}</span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-gray-100 space-y-1 text-xs">
          <div className="flex justify-between text-gray-600">
            <span>Tiền món:</span>
            <span>{formatVND(order.SubtotalAmount)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Phí giao hàng:</span>
            <span>{formatVND(order.DeliveryFee)}</span>
          </div>
          <div className="flex justify-between text-sm font-black text-gray-900 pt-1">
            <span>Tổng cộng:</span>
            <span className="text-orange-600">{formatVND(order.TotalAmount)}</span>
          </div>
        </div>
      </div>

      {/* Delivery & Payment Info */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-xs space-y-3 text-xs">
        <div className="flex items-start gap-2.5">
          <Store className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-gray-800">Cửa hàng phục vụ: {order.BranchName}</p>
            <p className="text-gray-600 text-[11px]">{order.BranchAddress}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-gray-800">Địa chỉ giao: {order.RecipientName}</p>
            <p className="text-gray-600 text-[11px]">{order.DeliveryAddress}</p>
            <p className="text-gray-600 text-[11px]">SĐT: {order.RecipientPhone}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pt-1 border-t border-gray-100">
          <CreditCard className="w-4 h-4 text-orange-600 shrink-0" />
          <div className="flex-1 flex items-center justify-between">
            <span className="text-gray-700">Hình thức: <strong>{order.PaymentMethod}</strong></span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                order.PaymentStatus === 'PAID'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {order.PaymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chờ thanh toán'}
            </span>
          </div>
        </div>
      </div>

      {/* Cancel Order Action (Only for PENDING status) */}
      {order.OrderStatus === 'PENDING' && (
        <button
          onClick={handleCancelOrder}
          disabled={cancelling}
          className="w-full py-2.5 px-4 rounded-xl border border-red-200 text-red-600 font-bold text-xs hover:bg-red-50 transition"
        >
          {cancelling ? 'Đang xử lý hủy...' : 'Hủy đơn hàng này'}
        </button>
      )}
    </div>
  );
};

export default OrderDetail;
