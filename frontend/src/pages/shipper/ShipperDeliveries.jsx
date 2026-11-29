import React, { useState, useEffect } from 'react';
import { Bike, MapPin, Phone, CheckCircle, PackageCheck, Clock, Navigation, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const ShipperDeliveries = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('AVAILABLE'); // 'AVAILABLE' | 'MY_DELIVERIES'
  const [availableOrders, setAvailableOrders] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [availRes, myRes] = await Promise.all([
        api.get('/deliveries/available'),
        api.get('/deliveries/my-deliveries'),
      ]);
      if (availRes.success) setAvailableOrders(availRes.data);
      if (myRes.success) setMyDeliveries(myRes.data);
    } catch (err) {
      console.error('Failed to load deliveries data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 12000);
    return () => clearInterval(interval);
  }, []);

  const handleAssignOrder = async (orderId) => {
    try {
      setActingId(orderId);
      const res = await api.post('/deliveries/assign', { orderId });
      if (res.success) {
        await fetchData();
        setActiveTab('MY_DELIVERIES');
      }
    } catch (err) {
      alert('Không thể nhận đơn: ' + err.message);
    } finally {
      setActingId(null);
    }
  };

  const handleUpdateProgress = async (deliveryId, status) => {
    try {
      setActingId(deliveryId);
      const res = await api.put(`/deliveries/${deliveryId}/progress`, { status });
      if (res.success) {
        await fetchData();
      }
    } catch (err) {
      alert('Không thể cập nhật tiến trình: ' + err.message);
    } finally {
      setActingId(null);
    }
  };

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <div className="space-y-4">
      {/* Tab Switcher */}
      <div className="flex bg-white p-1 rounded-2xl border border-gray-200 shadow-xs">
        <button
          onClick={() => setActiveTab('AVAILABLE')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'AVAILABLE'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <span>Đơn sẵn sàng nhận</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              activeTab === 'AVAILABLE' ? 'bg-emerald-800 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {availableOrders.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('MY_DELIVERIES')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'MY_DELIVERIES'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <span>Đơn của tôi</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              activeTab === 'MY_DELIVERIES' ? 'bg-emerald-800 text-white' : 'bg-gray-100 text-gray-600'
            }`}
          >
            {myDeliveries.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Available Orders to Pick Up */}
      {activeTab === 'AVAILABLE' && (
        <div className="space-y-3">
          {loading && availableOrders.length === 0 ? (
            <div className="space-y-2">
              {[1, 2].map((n) => (
                <div key={n} className="h-40 bg-gray-100 rounded-2xl animate-pulse"></div>
              ))}
            </div>
          ) : availableOrders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-8 text-center space-y-2">
              <Bike className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-xs font-bold text-gray-600">Hiện chưa có đơn nào sẵn sàng giao</p>
              <p className="text-[11px] text-gray-400">Hệ thống sẽ cập nhật ngay khi quán chuẩn bị xong món</p>
            </div>
          ) : (
            availableOrders.map((order) => (
              <div
                key={order.OrderId}
                className="bg-white rounded-3xl border border-gray-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <span className="font-mono font-bold text-xs text-gray-800">#{order.OrderCode}</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-extrabold text-[10px]">
                    Sẵn sàng giao
                  </span>
                </div>

                <div className="text-xs space-y-2">
                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">Điểm lấy hàng:</span>
                    <p className="font-bold text-gray-800">{order.BranchName}</p>
                    <p className="text-gray-500 text-[11px]">{order.BranchAddress}</p>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">Điểm giao hàng:</span>
                    <p className="font-bold text-gray-800">{order.RecipientName}</p>
                    <p className="text-gray-500 text-[11px]">{order.DeliveryAddress}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 block">Thu hộ (COD):</span>
                    <span className="font-black text-xs text-orange-600">
                      {order.PaymentMethod === 'COD' ? formatVND(order.TotalAmount) : '0đ (Đã trả)'}
                    </span>
                  </div>

                  <button
                    onClick={() => handleAssignOrder(order.OrderId)}
                    disabled={actingId === order.OrderId}
                    className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition"
                  >
                    {actingId === order.OrderId ? 'Đang nhận...' : '🛵 Nhận đơn ngay'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: My Active Deliveries */}
      {activeTab === 'MY_DELIVERIES' && (
        <div className="space-y-3">
          {myDeliveries.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 p-8 text-center space-y-2">
              <PackageCheck className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="text-xs font-bold text-gray-600">Bạn chưa nhận đơn giao nào</p>
              <button
                onClick={() => setActiveTab('AVAILABLE')}
                className="text-xs font-bold text-emerald-600 hover:underline"
              >
                Xem các đơn chờ nhận
              </button>
            </div>
          ) : (
            myDeliveries.map((del) => (
              <div
                key={del.DeliveryId}
                className="bg-white rounded-3xl border border-emerald-200 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <span className="font-mono font-bold text-xs text-emerald-800">#{del.OrderCode}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      del.DeliveryStatus === 'DELIVERING'
                        ? 'bg-amber-100 text-amber-800'
                        : del.DeliveryStatus === 'DELIVERED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {del.DeliveryStatus === 'ASSIGNED'
                      ? 'Đã nhận đơn'
                      : del.DeliveryStatus === 'DELIVERING'
                      ? 'Đang trên đường giao'
                      : 'Đã hoàn tất'}
                  </span>
                </div>

                <div className="text-xs space-y-2">
                  <div>
                    <span className="text-[10px] text-gray-400 font-semibold block uppercase">Khách hàng:</span>
                    <p className="font-bold text-gray-800">{del.RecipientName}</p>
                    <p className="text-gray-600 text-[11px]">{del.DeliveryAddress}</p>
                  </div>

                  {del.RecipientPhone && (
                    <a
                      href={`tel:${del.RecipientPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200 hover:bg-emerald-100 transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Gọi cho khách: {del.RecipientPhone}</span>
                    </a>
                  )}
                </div>

                {/* Progress Buttons */}
                <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                  {del.DeliveryStatus === 'ASSIGNED' && (
                    <button
                      onClick={() => handleUpdateProgress(del.DeliveryId, 'DELIVERING')}
                      disabled={actingId === del.DeliveryId}
                      className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Bắt đầu đi giao hàng</span>
                    </button>
                  )}

                  {del.DeliveryStatus === 'DELIVERING' && (
                    <button
                      onClick={() => handleUpdateProgress(del.DeliveryId, 'DELIVERED')}
                      disabled={actingId === del.DeliveryId}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Xác nhận đã giao tới khách</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default ShipperDeliveries;
