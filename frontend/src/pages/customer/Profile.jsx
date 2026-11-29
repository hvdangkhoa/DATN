import React, { useState, useEffect } from 'react';
import { User, MapPin, Heart, Plus, LogOut, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

const Profile = () => {
  const { user, logout, refreshProfile } = useAuth();

  const [preferences, setPreferences] = useState({
    IsVegetarian: false,
    MaxSpicyLevel: 3,
    Notes: '',
  });
  const [addresses, setAddresses] = useState([]);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefSuccess, setPrefSuccess] = useState(false);

  // New Address Modal state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Nhà riêng',
    recipientName: user?.FullName || '',
    phone: user?.Phone || '',
    addressLine: '',
    isDefault: false,
  });

  useEffect(() => {
    const loadProfileData = async () => {
      try {
        const [prefRes, addrRes] = await Promise.all([
          api.get('/users/preferences'),
          api.get('/users/addresses'),
        ]);
        if (prefRes.success && prefRes.data) {
          setPreferences({
            IsVegetarian: prefRes.data.IsVegetarian || false,
            MaxSpicyLevel: prefRes.data.MaxSpicyLevel ?? 3,
            Notes: prefRes.data.Notes || '',
          });
        }
        if (addrRes.success && addrRes.data) {
          setAddresses(addrRes.data);
        }
      } catch (err) {
        console.warn('Could not load user data:', err.message);
      }
    };
    loadProfileData();
  }, []);

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await api.put('/users/preferences', preferences);
      setPrefSuccess(true);
      setTimeout(() => setPrefSuccess(false), 2500);
    } catch (err) {
      alert('Không thể lưu sở thích: ' + err.message);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    if (!newAddr.addressLine.trim()) return;
    try {
      const res = await api.post('/users/addresses', newAddr);
      if (res.success) {
        setShowAddAddress(false);
        setNewAddr({
          label: 'Nhà riêng',
          recipientName: user?.FullName || '',
          phone: user?.Phone || '',
          addressLine: '',
          isDefault: false,
        });
        const addrRes = await api.get('/users/addresses');
        if (addrRes.success) setAddresses(addrRes.data);
      }
    } catch (err) {
      alert('Không thể thêm địa chỉ: ' + err.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-5">
      {/* User Header Card */}
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center font-black text-xl shadow-md shadow-orange-500/20">
            {user?.FullName?.charAt(0) || 'U'}
          </div>
          <div>
            <h1 className="font-extrabold text-base text-gray-900">{user?.FullName}</h1>
            <p className="text-xs text-gray-500">{user?.Email}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-700 text-[10px] font-bold">
                {user?.RoleName || user?.RoleCode}
              </span>
              {user?.Phone && <span className="text-[11px] text-gray-400">📱 {user?.Phone}</span>}
            </div>
          </div>
        </div>

        <button
          onClick={logout}
          className="p-2 rounded-xl text-red-500 hover:bg-red-50 transition"
          title="Đăng xuất"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* AI Dietary Preferences (Sở thích ăn uống phục vụ gợi ý AI) */}
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-amber-100 text-amber-700">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Sở thích ăn uống (Gợi ý AI)
              </h2>
              <p className="text-[11px] text-gray-400">Giúp trợ lý AI và hệ thống đề xuất món chuẩn vị nhất</p>
            </div>
          </div>
          {prefSuccess && (
            <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 animate-fade-in">
              <CheckCircle className="w-3.5 h-3.5" />
              Đã lưu
            </span>
          )}
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-3.5 text-xs">
          {/* Vegetarian Toggle */}
          <label className="flex items-center justify-between p-3 rounded-2xl bg-gray-50 border border-gray-100 cursor-pointer">
            <span className="font-semibold text-gray-800">🌱 Chế độ ăn chay (Vegetarian)</span>
            <input
              type="checkbox"
              checked={preferences.IsVegetarian}
              onChange={(e) => setPreferences({ ...preferences, IsVegetarian: e.target.checked })}
              className="w-4 h-4 text-emerald-600 rounded-md focus:ring-emerald-500"
            />
          </label>

          {/* Max Spicy Level Stepper / Radio */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1.5">
              🌶️ Mức độ cay tối đa có thể ăn:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { val: 0, label: '0: Không cay' },
                { val: 1, label: '1: Ít cay' },
                { val: 2, label: '2: Vừa' },
                { val: 3, label: '3: Siêu cay' },
              ].map((sp) => (
                <button
                  key={sp.val}
                  type="button"
                  onClick={() => setPreferences({ ...preferences, MaxSpicyLevel: sp.val })}
                  className={`py-2 px-2 rounded-xl border text-center font-semibold text-[11px] transition ${
                    preferences.MaxSpicyLevel === sp.val
                      ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-xs'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes & Allergy */}
          <div>
            <label className="block font-semibold text-gray-700 mb-1">
              Ghi chú khẩu vị & Dị ứng:
            </label>
            <textarea
              rows={2}
              value={preferences.Notes}
              onChange={(e) => setPreferences({ ...preferences, Notes: e.target.value })}
              placeholder="Vd: Dị ứng đậu phộng, không ăn hành tây, ít đường..."
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500 focus:bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingPrefs}
            className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs transition disabled:opacity-50"
          >
            {savingPrefs ? 'Đang cập nhật...' : 'Lưu sở thích ăn uống'}
          </button>
        </form>
      </div>

      {/* Address Book */}
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-orange-100 text-orange-700">
              <MapPin className="w-4 h-4" />
            </div>
            <h2 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Sổ địa chỉ nhận hàng ({addresses.length})
            </h2>
          </div>

          <button
            onClick={() => setShowAddAddress(!showAddAddress)}
            className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm mới</span>
          </button>
        </div>

        {/* New Address Form */}
        {showAddAddress && (
          <form onSubmit={handleCreateAddress} className="p-3.5 rounded-2xl bg-orange-50/50 border border-orange-200 space-y-2.5 text-xs animate-in fade-in">
            <p className="font-bold text-orange-900">Thêm địa chỉ giao hàng</p>
            <input
              type="text"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              placeholder="Nhãn (Nhà riêng, Công ty...)"
              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
              required
            />
            <input
              type="text"
              value={newAddr.addressLine}
              onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })}
              placeholder="Địa chỉ cụ thể (Số nhà, tên đường, Phường, Quận)"
              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newAddr.recipientName}
                onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                placeholder="Người nhận"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
                required
              />
              <input
                type="tel"
                value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                placeholder="Số điện thoại"
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
                required
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAddr.isDefault}
                  onChange={(e) => setNewAddr({ ...newAddr, isDefault: e.target.checked })}
                  className="rounded text-orange-600"
                />
                <span>Đặt làm địa chỉ mặc định</span>
              </label>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-orange-600 text-white font-bold text-xs hover:bg-orange-700"
              >
                Lưu địa chỉ
              </button>
            </div>
          </form>
        )}

        {/* Existing Addresses */}
        <div className="space-y-2">
          {addresses.map((addr) => (
            <div key={addr.AddressId} className="p-3 rounded-2xl border border-gray-100 bg-gray-50/50 text-xs flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-800">{addr.Label}</span>
                  {addr.IsDefault && (
                    <span className="px-1.5 py-0.2 rounded-md bg-orange-100 text-orange-700 text-[10px] font-bold">
                      Mặc định
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mt-0.5">{addr.AddressLine}</p>
                <p className="text-gray-400 text-[11px]">{addr.RecipientName} • {addr.Phone}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Profile;
