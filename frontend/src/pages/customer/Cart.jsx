import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2, Plus, Minus, MapPin, CreditCard, ArrowRight, ShoppingBag, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const Cart = () => {
  const { items, updateQuantity, removeItem, clearCart, subtotalAmount, deliveryFee, grandTotal, selectedBranch } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [customAddress, setCustomAddress] = useState('');
  const [recipientName, setRecipientName] = useState(user?.FullName || '');
  const [recipientPhone, setRecipientPhone] = useState(user?.Phone || '');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      const fetchAddresses = async () => {
        try {
          setLoadingAddresses(true);
          const res = await api.get('/users/addresses');
          if (res.success && res.data) {
            setAddresses(res.data);
            const defaultAddr = res.data.find((a) => a.IsDefault) || res.data[0];
            if (defaultAddr) {
              setSelectedAddressId(defaultAddr.AddressId);
              setRecipientName(defaultAddr.RecipientName || user?.FullName || '');
              setRecipientPhone(defaultAddr.Phone || user?.Phone || '');
            }
          }
        } catch (err) {
          console.warn('Could not fetch addresses:', err.message);
        } finally {
          setLoadingAddresses(false);
        }
      };
      fetchAddresses();
    }
  }, [isAuthenticated, user]);

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (items.length === 0) {
      setError('Giỏ hàng đang trống!');
      return;
    }

    let finalAddress = customAddress;
    if (selectedAddressId) {
      const found = addresses.find((a) => a.AddressId === selectedAddressId);
      if (found) finalAddress = found.AddressLine;
    }

    if (!finalAddress.trim()) {
      setError('Vui lòng chọn hoặc nhập địa chỉ giao hàng');
      return;
    }

    if (!recipientPhone.trim()) {
      setError('Vui lòng nhập số điện thoại người nhận');
      return;
    }

    setSubmitting(true);
    try {
      const orderPayload = {
        branchId: selectedBranch?.BranchId || 1,
        addressId: selectedAddressId || null,
        deliveryAddress: finalAddress,
        recipientName: recipientName || user?.FullName || 'Khách hàng',
        recipientPhone: recipientPhone || user?.Phone || '0901234567',
        note,
        paymentMethod,
        items: items.map((i) => ({
          itemId: i.ItemId,
          quantity: i.Quantity,
          notes: i.Notes || '',
        })),
      };

      const res = await api.post('/orders', orderPayload);
      if (res.success && res.data) {
        await clearCart();
        navigate(`/orders/${res.data.OrderId}`);
      }
    } catch (err) {
      setError(err.message || 'Đặt hàng không thành công');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-20 h-20 rounded-full bg-orange-50 text-orange-500 mx-auto flex items-center justify-center">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h2 className="text-lg font-bold text-gray-800">Giỏ hàng của bạn đang trống</h2>
        <p className="text-xs text-gray-600">Hãy dạo quanh thực đơn và chọn những món ăn ngon lành nhé!</p>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition"
        >
          Khám phá thực đơn ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-black text-gray-900 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-orange-600" />
          Giỏ Hàng ({items.length} món)
        </h1>
        <button onClick={clearCart} className="text-xs font-bold text-red-500 hover:underline">
          Xóa tất cả
        </button>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Item List */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-xs divide-y divide-gray-100">
        {items.map((item) => (
          <div key={item.ItemId} className="py-3 first:pt-0 last:pb-0 flex items-center gap-3">
            <img
              src={item.ImageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'}
              alt={item.ItemName}
              className="w-16 h-16 rounded-2xl object-cover bg-orange-50 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-xs text-gray-800 truncate">{item.ItemName}</h3>
              <p className="font-extrabold text-xs text-orange-600 mt-0.5">{formatVND(item.Price)}</p>
              {item.Notes && <p className="text-[10px] text-gray-600 truncate">Ghi chú: {item.Notes}</p>}
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center gap-2">
              <div className="flex items-center border border-gray-200 rounded-xl bg-gray-50 overflow-hidden">
                <button
                  onClick={() => updateQuantity(item.ItemId, item.Quantity - 1)}
                  className="p-1.5 hover:bg-gray-200 transition text-gray-600"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center text-xs font-bold text-gray-800">{item.Quantity}</span>
                <button
                  onClick={() => updateQuantity(item.ItemId, item.Quantity + 1)}
                  className="p-1.5 hover:bg-gray-200 transition text-gray-600"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                onClick={() => removeItem(item.ItemId)}
                className="p-1.5 text-gray-400 hover:text-red-500 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Delivery Information */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-xs space-y-3">
        <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-orange-600" />
          Địa chỉ nhận hàng
        </h2>

        {isAuthenticated && addresses.length > 0 && (
          <div className="space-y-2">
            {addresses.map((addr) => (
              <label
                key={addr.AddressId}
                className={`flex items-start gap-3 p-3 rounded-2xl border text-xs cursor-pointer transition ${
                  selectedAddressId === addr.AddressId
                    ? 'border-orange-500 bg-orange-50/50 text-orange-950 font-semibold'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selectedAddressId === addr.AddressId}
                  onChange={() => {
                    setSelectedAddressId(addr.AddressId);
                    setRecipientName(addr.RecipientName || user?.FullName || '');
                    setRecipientPhone(addr.Phone || user?.Phone || '');
                  }}
                  className="mt-0.5 text-orange-600 focus:ring-orange-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{addr.Label || 'Địa chỉ'}</span>
                    {addr.IsDefault && (
                      <span className="px-1.5 py-0.2 rounded-md bg-orange-200 text-orange-800 text-[10px]">Mặc định</span>
                    )}
                  </div>
                  <p className="text-gray-600 mt-0.5">{addr.AddressLine}</p>
                  <p className="text-gray-600 text-[11px]">Người nhận: {addr.RecipientName} • {addr.Phone}</p>
                </div>
              </label>
            ))}

            <label
              className={`flex items-center gap-3 p-3 rounded-2xl border text-xs cursor-pointer transition ${
                selectedAddressId === null
                  ? 'border-orange-500 bg-orange-50/50 text-orange-950 font-semibold'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name="address"
                checked={selectedAddressId === null}
                onChange={() => setSelectedAddressId(null)}
                className="text-orange-600 focus:ring-orange-500"
              />
              <span>Nhập địa chỉ giao hàng khác</span>
            </label>
          </div>
        )}

        {(selectedAddressId === null || !isAuthenticated) && (
          <div className="space-y-2.5 pt-1">
            <input
              type="text"
              value={customAddress}
              onChange={(e) => setCustomAddress(e.target.value)}
              placeholder="Số nhà, tên đường, Phường, Quận (TP.HCM)"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Tên người nhận"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="tel"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="Số điện thoại"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
        )}

        {/* Note for Kitchen */}
        <div className="pt-2">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú cho quán (vd: Không cay, nhiều đá, chia 2 phần...)"
            className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Payment Method */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-xs space-y-3">
        <h2 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-orange-600" />
          Phương thức thanh toán
        </h2>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'COD', label: 'Tiền mặt', desc: 'Thanh toán khi nhận' },
            { id: 'VNPAY', label: 'VNPAY', desc: 'Cổng Sandbox VNPAY' },
            { id: 'MOMO', label: 'Ví MoMo', desc: 'Cổng Sandbox MoMo' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setPaymentMethod(m.id)}
              className={`p-3 rounded-2xl border text-center transition flex flex-col items-center gap-1 ${
                paymentMethod === m.id
                  ? 'border-orange-500 bg-orange-50 text-orange-950 font-bold shadow-xs'
                  : 'border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span className="text-xs">{m.label}</span>
              <span className="text-[10px] text-gray-600 leading-tight">{m.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Order Summary & Submit */}
      <div className="bg-white rounded-3xl border border-gray-100 p-4 shadow-xs space-y-2.5">
        <div className="flex justify-between text-xs text-gray-600">
          <span>Tiền món:</span>
          <span className="font-semibold text-gray-800">{formatVND(subtotalAmount)}</span>
        </div>
        <div className="flex justify-between text-xs text-gray-600">
          <span>Phí giao hàng:</span>
          <span className="font-semibold text-gray-800">{formatVND(deliveryFee)}</span>
        </div>
        <div className="pt-2 border-t border-gray-100 flex justify-between text-sm font-black text-gray-900">
          <span>Tổng thanh toán:</span>
          <span className="text-orange-600 text-base">{formatVND(grandTotal)}</span>
        </div>

        <button
          onClick={handleCheckout}
          disabled={submitting}
          className="w-full mt-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-black text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          {submitting ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          ) : (
            <>
              <span>Xác nhận Đặt hàng</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Cart;
