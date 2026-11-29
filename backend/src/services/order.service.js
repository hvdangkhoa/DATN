/**
 * order.service.js
 * Quản lý quy trình đặt hàng, cập nhật trạng thái đơn, thanh toán và hủy đơn
 */

const { getPool, getSql } = require('../config/database');

/**
 * Tạo mã đơn hàng duy nhất theo định dạng FB{YYYYMMDD}-{XXXX}
 */
function generateOrderCode() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `FB${yyyy}${mm}${dd}-${randomSuffix}`;
}

/**
 * Đặt hàng mới (Database Transaction)
 */
async function createOrder(customerId, orderData) {
    const {
        branchId,
        orderType = 'DELIVERY',
        paymentMethod = 'COD',
        recipientName,
        recipientPhone,
        deliveryAddress,
        deliveryLatitude,
        deliveryLongitude,
        note,
        items, // Mảng [{ itemId, quantity, note }] (nếu không truyền sẽ lấy từ Cart)
    } = orderData;

    if (!branchId) throw new Error('Vui lòng chọn chi nhánh thực hiện đơn hàng.');
    if (!recipientName || !recipientPhone) throw new Error('Tên và số điện thoại người nhận là bắt buộc.');
    if (orderType === 'DELIVERY' && (!deliveryAddress || deliveryAddress.trim() === '')) {
        throw new Error('Đơn giao hàng yêu cầu cung cấp địa chỉ nhận hàng.');
    }

    const pool = getPool();
    const sql = getSql();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
        let orderItemsList = items;

        // Nếu client không gửi danh sách items trực tiếp thì đọc từ giỏ hàng của user
        if (!orderItemsList || !Array.isArray(orderItemsList) || orderItemsList.length === 0) {
            const cartItemsRes = await new sql.Request(transaction)
                .input('UserId', sql.Int, customerId)
                .query(`
                    SELECT ci.ItemId, ci.Quantity, ci.Note
                    FROM dbo.CartItems ci
                    INNER JOIN dbo.Carts c ON ci.CartId = c.CartId
                    WHERE c.UserId = @UserId;
                `);
            orderItemsList = cartItemsRes.recordset;
        }

        if (!orderItemsList || orderItemsList.length === 0) {
            throw new Error('Giỏ hàng đang trống. Vui lòng chọn món trước khi đặt hàng.');
        }

        // Lấy thông tin chi tiết và giá hiệu lực của từng món
        let subtotal = 0;
        const verifiedItems = [];

        for (const it of orderItemsList) {
            const itemRes = await new sql.Request(transaction)
                .input('ItemId', sql.Int, it.itemId || it.ItemId)
                .input('BranchId', sql.Int, branchId)
                .query(`
                    SELECT 
                        m.ItemId,
                        m.ItemName,
                        m.BasePrice,
                        ISNULL(bmi.PriceOverride, m.BasePrice) AS EffectivePrice,
                        ISNULL(bmi.IsAvailable, 1) AS IsAvailable
                    FROM dbo.MenuItems m
                    LEFT JOIN dbo.BranchMenuItems bmi ON m.ItemId = bmi.ItemId AND bmi.BranchId = @BranchId
                    WHERE m.ItemId = @ItemId AND m.IsActive = 1;
                `);

            const item = itemRes.recordset[0];
            if (!item) throw new Error(`Món ăn ID ${it.itemId || it.ItemId} không tồn tại hoặc đã ngừng kinh doanh.`);
            if (!item.IsAvailable) throw new Error(`Món "${item.ItemName}" hiện tạm hết tại chi nhánh này.`);

            const qty = parseInt(it.quantity || it.Quantity, 10) || 1;
            const unitPrice = Number(item.EffectivePrice);
            const lineTotal = unitPrice * qty;
            subtotal += lineTotal;

            verifiedItems.push({
                itemId: item.ItemId,
                itemName: item.ItemName,
                unitPrice,
                quantity: qty,
                lineTotal,
                note: it.note || it.Note || null,
            });
        }

        const deliveryFee = orderType === 'DELIVERY' ? 15000 : 0;
        const discountAmount = 0;
        const orderCode = generateOrderCode();

        // Trạng thái đơn và thanh toán ban đầu theo quy ước đồ án
        const status = (paymentMethod === 'VNPAY' || paymentMethod === 'MOMO') ? 'AWAITING_PAYMENT' : 'PENDING';
        const paymentStatus = (paymentMethod === 'VNPAY' || paymentMethod === 'MOMO') ? 'PENDING' : 'UNPAID';

        // 1. Chèn đơn hàng Orders
        const orderInsertRes = await new sql.Request(transaction)
            .input('OrderCode', sql.NVarChar(30), orderCode)
            .input('CustomerId', sql.Int, customerId)
            .input('BranchId', sql.Int, branchId)
            .input('OrderType', sql.NVarChar(20), orderType)
            .input('Status', sql.NVarChar(30), status)
            .input('PaymentMethod', sql.NVarChar(20), paymentMethod)
            .input('PaymentStatus', sql.NVarChar(20), paymentStatus)
            .input('Subtotal', sql.Decimal(18, 0), subtotal)
            .input('DeliveryFee', sql.Decimal(18, 0), deliveryFee)
            .input('DiscountAmount', sql.Decimal(18, 0), discountAmount)
            .input('RecipientName', sql.NVarChar(100), recipientName)
            .input('RecipientPhone', sql.NVarChar(20), recipientPhone)
            .input('DeliveryAddress', sql.NVarChar(255), deliveryAddress || null)
            .input('DeliveryLatitude', sql.Decimal(9, 6), deliveryLatitude || null)
            .input('DeliveryLongitude', sql.Decimal(9, 6), deliveryLongitude || null)
            .input('Note', sql.NVarChar(500), note || null)
            .query(`
                INSERT INTO dbo.Orders (
                    OrderCode, CustomerId, BranchId, OrderType, Status, PaymentMethod, PaymentStatus,
                    Subtotal, DeliveryFee, DiscountAmount, RecipientName, RecipientPhone,
                    DeliveryAddress, DeliveryLatitude, DeliveryLongitude, Note
                )
                OUTPUT INSERTED.*
                VALUES (
                    @OrderCode, @CustomerId, @BranchId, @OrderType, @Status, @PaymentMethod, @PaymentStatus,
                    @Subtotal, @DeliveryFee, @DiscountAmount, @RecipientName, @RecipientPhone,
                    @DeliveryAddress, @DeliveryLatitude, @DeliveryLongitude, @Note
                );
            `);

        const newOrder = orderInsertRes.recordset[0];
        const orderId = newOrder.OrderId;

        // 2. Chèn OrderItems
        for (const item of verifiedItems) {
            await new sql.Request(transaction)
                .input('OrderId', sql.Int, orderId)
                .input('ItemId', sql.Int, item.itemId)
                .input('ItemName', sql.NVarChar(150), item.itemName)
                .input('UnitPrice', sql.Decimal(18, 0), item.unitPrice)
                .input('Quantity', sql.Int, item.quantity)
                .input('Note', sql.NVarChar(255), item.note)
                .query(`
                    INSERT INTO dbo.OrderItems (OrderId, ItemId, ItemName, UnitPrice, Quantity, Note)
                    VALUES (@OrderId, @ItemId, @ItemName, @UnitPrice, @Quantity, @Note);
                `);
        }

        // 3. Chèn OrderStatusHistory
        await new sql.Request(transaction)
            .input('OrderId', sql.Int, orderId)
            .input('Status', sql.NVarChar(30), status)
            .input('ChangedBy', sql.Int, customerId)
            .input('Note', sql.NVarChar(255), 'Khách hàng khởi tạo đơn hàng qua ứng dụng')
            .query(`
                INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note)
                VALUES (@OrderId, @Status, @ChangedBy, @Note);
            `);

        // 4. Khởi tạo bản ghi Payments
        const totalAmount = subtotal + deliveryFee - discountAmount;
        const txnRef = (paymentMethod === 'COD') ? orderCode : `${paymentMethod}_${orderCode}`;

        await new sql.Request(transaction)
            .input('OrderId', sql.Int, orderId)
            .input('Provider', sql.NVarChar(20), paymentMethod)
            .input('Amount', sql.Decimal(18, 0), totalAmount)
            .input('Status', sql.NVarChar(30), 'PENDING')
            .input('TxnRef', sql.NVarChar(64), txnRef)
            .query(`
                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef)
                VALUES (@OrderId, @Provider, @Amount, @Status, @TxnRef);
            `);

        // 5. Nếu là đơn DELIVERY, tạo sẵn bản ghi Deliveries
        if (orderType === 'DELIVERY') {
            await new sql.Request(transaction)
                .input('OrderId', sql.Int, orderId)
                .query(`
                    INSERT INTO dbo.Deliveries (OrderId, ShipperId, AssignedBy, DeliveryStatus)
                    VALUES (@OrderId, 11, 1, 'ASSIGNED'); -- Tạm gán shipper demo 11
                `);
        }

        // 6. Làm trống giỏ hàng của khách sau khi đặt thành công
        await new sql.Request(transaction)
            .input('UserId', sql.Int, customerId)
            .query(`
                DELETE ci 
                FROM dbo.CartItems ci
                INNER JOIN dbo.Carts c ON ci.CartId = c.CartId
                WHERE c.UserId = @UserId;
            `);

        await transaction.commit();
        return getOrderById(orderId);
    } catch (err) {
        await transaction.rollback();
        throw err;
    }
}

/**
 * Lấy danh sách đơn hàng có phân quyền theo 5 vai trò
 */
async function getOrders(currentUser, { status, branchId, orderType, search, limit = 50 }) {
    const pool = getPool();
    const sql = getSql();
    let query = `
        SELECT 
            o.OrderId,
            o.OrderCode,
            o.CustomerId,
            u.FullName AS CustomerName,
            u.Phone AS CustomerPhone,
            o.BranchId,
            b.BranchName,
            o.OrderType,
            o.Status,
            o.PaymentMethod,
            o.PaymentStatus,
            o.Subtotal,
            o.DeliveryFee,
            o.DiscountAmount,
            o.TotalAmount,
            o.RecipientName,
            o.RecipientPhone,
            o.DeliveryAddress,
            o.CreatedAt,
            o.PaidAt,
            o.CompletedAt,
            (SELECT COUNT(1) FROM dbo.OrderItems WHERE OrderId = o.OrderId) AS TotalItems
        FROM dbo.Orders o
        INNER JOIN dbo.Users u ON o.CustomerId = u.UserId
        INNER JOIN dbo.Branches b ON o.BranchId = b.BranchId
        WHERE 1 = 1
    `;

    const req = pool.request();

    // Phân quyền dữ liệu theo vai trò
    if (currentUser.roleCode === 'CUSTOMER') {
        // Khách hàng chỉ xem đơn của chính mình
        query += ` AND o.CustomerId = @CustomerId`;
        req.input('CustomerId', sql.Int, currentUser.userId);
    } else if (currentUser.roleCode === 'SHIPPER') {
        // Shipper xem các đơn được phân công giao
        query += ` AND EXISTS (SELECT 1 FROM dbo.Deliveries d WHERE d.OrderId = o.OrderId AND d.ShipperId = @ShipperId)`;
        req.input('ShipperId', sql.Int, currentUser.userId);
    } else if (currentUser.roleCode === 'STAFF' || currentUser.roleCode === 'BRANCH_MANAGER') {
        // Nhân viên và Quản lý xem đơn của chi nhánh mình phụ trách
        if (currentUser.branchId) {
            query += ` AND o.BranchId = @UserBranchId`;
            req.input('UserBranchId', sql.Int, currentUser.branchId);
        }
    }
    // ADMIN xem tất cả

    // Bộ lọc tùy chọn
    if (status) {
        query += ` AND o.Status = @Status`;
        req.input('Status', sql.NVarChar(30), status);
    }
    if (branchId) {
        query += ` AND o.BranchId = @FilterBranchId`;
        req.input('FilterBranchId', sql.Int, parseInt(branchId, 10));
    }
    if (orderType) {
        query += ` AND o.OrderType = @OrderType`;
        req.input('OrderType', sql.NVarChar(20), orderType);
    }
    if (search) {
        query += ` AND (o.OrderCode LIKE @Search OR o.RecipientName LIKE @Search OR o.RecipientPhone LIKE @Search)`;
        req.input('Search', sql.NVarChar(100), `%${search.trim()}%`);
    }

    query += ` ORDER BY o.OrderId DESC;`;

    const result = await req.query(query);
    return result.recordset;
}

/**
 * Xem chi tiết 1 đơn hàng (gồm items, lịch sử chuyển trạng thái, thông tin giao hàng)
 */
async function getOrderById(orderId, currentUser) {
    const pool = getPool();
    const sql = getSql();
    const req = pool.request().input('OrderId', sql.Int, orderId);

    let authClause = '';
    if (currentUser && currentUser.roleCode === 'CUSTOMER') {
        authClause = ' AND o.CustomerId = @CustomerId';
        req.input('CustomerId', sql.Int, currentUser.userId);
    }

    const orderRes = await req.query(`
        SELECT 
            o.*,
            u.FullName AS CustomerName,
            u.Email AS CustomerEmail,
            b.BranchName,
            b.Address AS BranchAddress,
            b.Phone AS BranchPhone
        FROM dbo.Orders o
        INNER JOIN dbo.Users u ON o.CustomerId = u.UserId
        INNER JOIN dbo.Branches b ON o.BranchId = b.BranchId
        WHERE o.OrderId = @OrderId ${authClause};
    `);

    const order = orderRes.recordset[0];
    if (!order) return null;

    // Lấy danh sách món trong đơn
    const itemsRes = await pool.request()
        .input('OrderId', sql.Int, orderId)
        .query(`
            SELECT oi.OrderItemId, oi.ItemId, oi.ItemName, oi.UnitPrice, oi.Quantity, oi.LineTotal, oi.Note, m.ImageUrl
            FROM dbo.OrderItems oi
            LEFT JOIN dbo.MenuItems m ON oi.ItemId = m.ItemId
            WHERE oi.OrderId = @OrderId;
        `);
    order.items = itemsRes.recordset;

    // Lấy lịch sử trạng thái
    const historyRes = await pool.request()
        .input('OrderId', sql.Int, orderId)
        .query(`
            SELECT h.HistoryId, h.Status, h.Note, h.ChangedAt, u.FullName AS ChangedByName
            FROM dbo.OrderStatusHistory h
            LEFT JOIN dbo.Users u ON h.ChangedBy = u.UserId
            WHERE h.OrderId = @OrderId
            ORDER BY h.ChangedAt ASC;
        `);
    order.statusHistory = historyRes.recordset;

    // Lấy thông tin giao hàng (nếu có)
    const delivRes = await pool.request()
        .input('OrderId', sql.Int, orderId)
        .query(`
            SELECT d.*, s.FullName AS ShipperName, s.Phone AS ShipperPhone
            FROM dbo.Deliveries d
            LEFT JOIN dbo.Users s ON d.ShipperId = s.UserId
            WHERE d.OrderId = @OrderId;
        `);
    order.delivery = delivRes.recordset[0] || null;

    return order;
}

/**
 * Cập nhật trạng thái tiến trình đơn hàng (Nhân viên, Quản lý, Shipper)
 */
async function updateOrderStatus(orderId, newStatus, currentUser, note) {
    const validStatuses = ['AWAITING_PAYMENT', 'PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'DELIVERING', 'COMPLETED', 'CANCELLED'];
    if (!validStatuses.includes(newStatus)) {
        throw new Error(`Trạng thái không hợp lệ: ${newStatus}`);
    }

    const pool = getPool();
    const sql = getSql();
    const currentOrder = await getOrderById(orderId);
    if (!currentOrder) throw new Error('Không tìm thấy đơn hàng.');

    const isCompleted = newStatus === 'COMPLETED';
    const isCancelled = newStatus === 'CANCELLED';

    // Cập nhật Orders
    await pool.request()
        .input('OrderId', sql.Int, orderId)
        .input('Status', sql.NVarChar(30), newStatus)
        .input('HandledBy', sql.Int, currentUser.userId)
        .input('CompletedAt', sql.DateTime2(0), isCompleted ? new Date() : null)
        .query(`
            UPDATE dbo.Orders
            SET 
                Status = @Status,
                HandledBy = ISNULL(@HandledBy, HandledBy),
                CompletedAt = CASE WHEN @Status = 'COMPLETED' THEN SYSDATETIME() ELSE CompletedAt END,
                UpdatedAt = SYSDATETIME()
            WHERE OrderId = @OrderId;
        `);

    // Ghi OrderStatusHistory
    await pool.request()
        .input('OrderId', sql.Int, orderId)
        .input('Status', sql.NVarChar(30), newStatus)
        .input('ChangedBy', sql.Int, currentUser.userId)
        .input('Note', sql.NVarChar(255), note || `Cập nhật trạng thái sang ${newStatus}`)
        .query(`
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note)
            VALUES (@OrderId, @Status, @ChangedBy, @Note);
        `);

    // Nếu đơn COD hoàn thành, đánh dấu đã thanh toán thành công
    if (isCompleted && currentOrder.PaymentMethod === 'COD') {
        await pool.request()
            .input('OrderId', sql.Int, orderId)
            .query(`
                UPDATE dbo.Orders SET PaymentStatus = 'PAID', PaidAt = SYSDATETIME() WHERE OrderId = @OrderId;
                UPDATE dbo.Payments SET Status = 'SUCCESS', PaidAt = SYSDATETIME() WHERE OrderId = @OrderId AND Provider = 'COD';
            `);
    }

    return getOrderById(orderId);
}

/**
 * Khách hàng hoặc cửa hàng hủy đơn
 */
async function cancelOrder(orderId, currentUser, reason) {
    const pool = getPool();
    const sql = getSql();
    const order = await getOrderById(orderId, currentUser.roleCode === 'CUSTOMER' ? currentUser : null);
    if (!order) throw new Error('Không tìm thấy đơn hàng.');

    if (['DELIVERING', 'COMPLETED', 'CANCELLED'].includes(order.Status)) {
        throw new Error(`Đơn hàng đang ở trạng thái "${order.Status}", không thể hủy.`);
    }

    await pool.request()
        .input('OrderId', sql.Int, orderId)
        .input('CancelReason', sql.NVarChar(255), reason || 'Khách hàng yêu cầu hủy đơn')
        .query(`
            UPDATE dbo.Orders 
            SET Status = 'CANCELLED', CancelReason = @CancelReason, UpdatedAt = SYSDATETIME()
            WHERE OrderId = @OrderId;
        `);

    await pool.request()
        .input('OrderId', sql.Int, orderId)
        .input('ChangedBy', sql.Int, currentUser.userId)
        .input('Note', sql.NVarChar(255), reason || 'Hủy đơn hàng')
        .query(`
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note)
            VALUES (@OrderId, 'CANCELLED', @ChangedBy, @Note);
        `);

    return getOrderById(orderId);
}

module.exports = {
    createOrder,
    getOrders,
    getOrderById,
    updateOrderStatus,
    cancelOrder,
};
