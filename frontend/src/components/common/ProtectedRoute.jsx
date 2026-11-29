import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Route Guard kiểm tra đăng nhập và phân quyền theo RoleCode
 * @param {Array<string>} allowedRoles - Danh sách các role được phép truy cập (vd: ['ADMIN', 'BRANCH_MANAGER'])
 */
const ProtectedRoute = ({ allowedRoles = [] }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-500 border-t-transparent"></div>
          <span className="text-sm font-medium text-gray-500">Đang tải ứng dụng...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.RoleCode)) {
    // Điều hướng về trang phù hợp với role của user
    switch (user.RoleCode) {
      case 'ADMIN':
        return <Navigate to="/admin" replace />;
      case 'BRANCH_MANAGER':
        return <Navigate to="/manager" replace />;
      case 'STAFF':
        return <Navigate to="/staff" replace />;
      case 'SHIPPER':
        return <Navigate to="/shipper" replace />;
      case 'CUSTOMER':
      default:
        return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
};

export default ProtectedRoute;
