import React, { useState, useEffect } from 'react';
import { LayoutDashboard, TrendingUp, ShoppingBag, Users, AlertTriangle, ArrowUpRight, Store } from 'lucide-react';
import api from '../../services/api';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setLoading(true);
        const res = await api.get('/stats/overview');
        if (res.success && res.data) {
          setStats(res.data);
        }
      } catch (err) {
        console.error('Failed to load stats overview:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, []);

  const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
          <LayoutDashboard className="w-6 h-6 text-orange-600" />
          Bảng Điều Khiển Quản Trị Hệ Thống
        </h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Theo dõi doanh số, lưu lượng đơn hàng và tình hình nguyên liệu toàn chuỗi
        </p>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase">Doanh thu hôm nay</span>
            <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black text-gray-900">
            {formatVND(stats?.kpi?.todayRevenue || 0)}
          </p>
          <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" /> Cập nhật tức thì
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase">Doanh thu tháng</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black text-blue-600">
            {formatVND(stats?.kpi?.monthRevenue || 0)}
          </p>
          <span className="text-[10px] text-gray-400 font-medium">Toàn hệ thống 3 chi nhánh</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase">Tổng đơn hàng</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black text-gray-900">{stats?.kpi?.totalOrders || 0}</p>
          <span className="text-[10px] text-amber-700 font-medium">Đơn hàng đã phát sinh</span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 uppercase">Người dùng</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl font-black text-purple-600">{stats?.kpi?.activeUsers || 0}</p>
          <span className="text-[10px] text-gray-400 font-medium">5 vai trò hệ thống</span>
        </div>
      </div>

      {/* Two Columns: Top Sellers & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Sellers Table */}
        <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-black text-gray-800 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-orange-600" />
            Top Món Ăn Bán Chạy Nhất
          </h2>

          <div className="divide-y divide-gray-100">
            {stats?.topSellers?.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">Chưa có dữ liệu bán</p>
            ) : (
              stats?.topSellers?.map((item, idx) => (
                <div key={item.ItemId} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-orange-100 text-orange-700 font-bold flex items-center justify-center text-xs">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-gray-800">{item.ItemName}</p>
                      <p className="text-[11px] text-gray-400">Đã bán: {item.TotalSold} phần</p>
                    </div>
                  </div>
                  <span className="font-extrabold text-orange-600">{formatVND(item.TotalRevenue)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-black text-gray-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            Cảnh Báo Tồn Kho Nguyên Liệu
          </h2>

          <div className="space-y-2.5">
            {stats?.lowStockAlerts?.length === 0 ? (
              <p className="text-xs text-emerald-600 py-4 text-center font-medium">
                ✅ Tất cả nguyên liệu đều ở mức an toàn
              </p>
            ) : (
              stats?.lowStockAlerts?.map((stock, i) => (
                <div
                  key={i}
                  className="p-3 rounded-2xl bg-red-50/60 border border-red-100 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-red-900">{stock.IngredientName}</span>
                    <p className="text-[11px] text-red-600">{stock.BranchName}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-extrabold text-red-700">
                      {stock.CurrentStock} / Min: {stock.ReorderLevel} {stock.Unit}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
