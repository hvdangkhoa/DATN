import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';

// Layouts
import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';
import ShipperLayout from './layouts/ShipperLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import OAuthCallback from './pages/auth/OAuthCallback';
import Home from './pages/customer/Home';
import Menu from './pages/customer/Menu';
import Cart from './pages/customer/Cart';
import Orders from './pages/customer/Orders';
import OrderDetail from './pages/customer/OrderDetail';
import Profile from './pages/customer/Profile';

import StaffOrders from './pages/staff/StaffOrders';
import ManagerMenu from './pages/manager/ManagerMenu';
import ShipperDeliveries from './pages/shipper/ShipperDeliveries';
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/auth/:provider/callback" element={<OAuthCallback />} />

            {/* Customer Portal (Mobile-First) */}
            <Route element={<CustomerLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* Shipper Portal (Mobile-First) */}
            <Route element={<ProtectedRoute allowedRoles={['SHIPPER', 'ADMIN']} />}>
              <Route element={<ShipperLayout />}>
                <Route path="/shipper" element={<ShipperDeliveries />} />
                <Route path="/shipper/active" element={<ShipperDeliveries />} />
              </Route>
            </Route>

            {/* Staff, Manager & Admin Portal */}
            <Route element={<ProtectedRoute allowedRoles={['STAFF', 'BRANCH_MANAGER', 'ADMIN']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/staff" element={<StaffOrders />} />
                <Route path="/manager" element={<ManagerMenu />} />
              </Route>
            </Route>

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
