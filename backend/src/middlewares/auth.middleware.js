/**
 * auth.middleware.js
 * Middleware xác thực JSON Web Token (JWT) và kiểm tra phân quyền 5 vai trò:
 * ADMIN, BRANCH_MANAGER, STAFF, SHIPPER, CUSTOMER.
 */

const jwt = require('jsonwebtoken');

/**
 * Xác thực Bearer Token từ Header Authorization
 */
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            data: null,
            message: 'Yêu cầu đăng nhập. Token xác thực không tồn tại.',
        });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fnb_super_secret_jwt_key_2026_graduation_project');
        req.user = decoded; // { userId, roleId, roleCode, email, fullName, branchId }
        next();
    } catch (err) {
        return res.status(401).json({
            success: false,
            data: null,
            message: 'Phiên đăng nhập đã hết hạn hoặc token không hợp lệ.',
            error: err.message,
        });
    }
}

/**
 * Phân quyền dựa trên danh sách RoleCode cho phép
 * @param  {...string} allowedRoles - Ví dụ: 'ADMIN', 'BRANCH_MANAGER', 'STAFF'
 */
function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !req.user.roleCode) {
            return res.status(403).json({
                success: false,
                data: null,
                message: 'Không tìm thấy thông tin phân quyền người dùng.',
            });
        }

        if (!allowedRoles.includes(req.user.roleCode)) {
            return res.status(403).json({
                success: false,
                data: null,
                message: `Quyền truy cập bị từ chối. Thao tác chỉ dành cho vai trò: ${allowedRoles.join(', ')}.`,
            });
        }

        next();
    };
}

module.exports = {
    verifyToken,
    authorizeRoles,
};
