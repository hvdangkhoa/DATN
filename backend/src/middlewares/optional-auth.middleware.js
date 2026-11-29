/**
 * optional-auth.middleware.js
 * Middleware xác thực tùy chọn: Nếu có token thì giải mã lấy thông tin user,
 * nếu không có token vẫn cho phép đi tiếp (dưới danh nghĩa khách vãng lai).
 */

const jwt = require('jsonwebtoken');

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded;
  } catch (err) {
    // Token không hợp lệ thì coi như khách vãng lai
    req.user = null;
  }
  next();
};

module.exports = optionalAuth;
