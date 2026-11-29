-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 03_create_indexes_views.sql
-- Mục đích: Tạo các Index tối ưu hiệu năng và 7 View nghiệp vụ phục vụ API & AI
-- Tính chất: Idempotent (kiểm tra sys.indexes và CREATE OR ALTER VIEW)
-- ============================================================================

USE [FnbChainDB];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

PRINT N'============================================================================';
PRINT N'Đang bắt đầu tạo Indexes và Views...';
PRINT N'============================================================================';
GO

-- ============================================================================
-- PHẦN 1: INDEXES
-- ============================================================================

-- 1. Unique filtered index trên Phone của Users (chỉ ràng buộc duy nhất khi Phone khác NULL)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UQ_Users_Phone' AND object_id = OBJECT_ID(N'dbo.Users'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UQ_Users_Phone
    ON dbo.Users(Phone)
    WHERE Phone IS NOT NULL;
    PRINT N'-> Đã tạo filtered index UQ_Users_Phone';
END
GO

-- 2. Unique filtered index chống ghi nhận trùng lặp callback/IPN từ cổng thanh toán
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UQ_Payments_Provider_ProviderTransactionNo' AND object_id = OBJECT_ID(N'dbo.Payments'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UQ_Payments_Provider_ProviderTransactionNo
    ON dbo.Payments(Provider, ProviderTransactionNo)
    WHERE ProviderTransactionNo IS NOT NULL;
    PRINT N'-> Đã tạo filtered index UQ_Payments_Provider_ProviderTransactionNo';
END
GO

-- 3. Index phục vụ tìm kiếm đơn hàng theo chi nhánh, trạng thái và thời gian tạo
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Orders_Branch_Status_CreatedAt' AND object_id = OBJECT_ID(N'dbo.Orders'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Orders_Branch_Status_CreatedAt
    ON dbo.Orders(BranchId, Status, CreatedAt)
    INCLUDE (OrderCode, CustomerId, TotalAmount, PaymentMethod, PaymentStatus);
    PRINT N'-> Đã tạo index IX_Orders_Branch_Status_CreatedAt';
END
GO

-- 4. Index phục vụ tra cứu lịch sử đơn của từng khách hàng
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Orders_Customer_CreatedAt' AND object_id = OBJECT_ID(N'dbo.Orders'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Orders_Customer_CreatedAt
    ON dbo.Orders(CustomerId, CreatedAt)
    INCLUDE (OrderCode, BranchId, Status, TotalAmount, PaymentStatus);
    PRINT N'-> Đã tạo index IX_Orders_Customer_CreatedAt';
END
GO

-- 5. Index thống kê món bán theo ItemId trên OrderItems
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrderItems_ItemId' AND object_id = OBJECT_ID(N'dbo.OrderItems'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_OrderItems_ItemId
    ON dbo.OrderItems(ItemId)
    INCLUDE (OrderId, Quantity, UnitPrice, LineTotal);
    PRINT N'-> Đã tạo index IX_OrderItems_ItemId';
END
GO

-- 6. Index tra cứu OrderId trên OrderItems
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrderItems_OrderId' AND object_id = OBJECT_ID(N'dbo.OrderItems'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_OrderItems_OrderId
    ON dbo.OrderItems(OrderId)
    INCLUDE (ItemId, ItemName, Quantity, UnitPrice, LineTotal);
    PRINT N'-> Đã tạo index IX_OrderItems_OrderId';
END
GO

-- 7. Index tra cứu thanh toán theo đơn hàng
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Payments_OrderId' AND object_id = OBJECT_ID(N'dbo.Payments'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Payments_OrderId
    ON dbo.Payments(OrderId)
    INCLUDE (Provider, Amount, Status, TxnRef, PaidAt);
    PRINT N'-> Đã tạo index IX_Payments_OrderId';
END
GO

-- 8. Index quét các giao dịch chờ thanh toán / hết hạn (dùng cho background job quét đơn timeout)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Payments_Status_ExpiresAt' AND object_id = OBJECT_ID(N'dbo.Payments'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Payments_Status_ExpiresAt
    ON dbo.Payments(Status, ExpiresAt)
    INCLUDE (OrderId, Provider, TxnRef);
    PRINT N'-> Đã tạo index IX_Payments_Status_ExpiresAt';
END
GO

-- 9. Index tra cứu log callback theo PaymentId
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_PaymentCallbackLogs_PaymentId' AND object_id = OBJECT_ID(N'dbo.PaymentCallbackLogs'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_PaymentCallbackLogs_PaymentId
    ON dbo.PaymentCallbackLogs(PaymentId)
    INCLUDE (Provider, CallbackType, ReceivedAt, SignatureValid);
    PRINT N'-> Đã tạo index IX_PaymentCallbackLogs_PaymentId';
END
GO

-- 10. Index gợi ý món cho khách hàng theo thời gian
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Recommendations_User_CreatedAt' AND object_id = OBJECT_ID(N'dbo.Recommendations'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Recommendations_User_CreatedAt
    ON dbo.Recommendations(UserId, CreatedAt)
    INCLUDE (ItemId, Source, Score, WasClicked, WasOrdered);
    PRINT N'-> Đã tạo index IX_Recommendations_User_CreatedAt';
END
GO

-- 11. Các Index bổ trợ cho Khóa ngoại (Foreign Keys) để tối ưu JOIN
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Users_RoleId' AND object_id = OBJECT_ID(N'dbo.Users'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Users_RoleId ON dbo.Users(RoleId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Employees_UserId' AND object_id = OBJECT_ID(N'dbo.Employees'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Employees_UserId ON dbo.Employees(UserId);
    CREATE NONCLUSTERED INDEX IX_Employees_BranchId ON dbo.Employees(BranchId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_CustomerAddresses_UserId' AND object_id = OBJECT_ID(N'dbo.CustomerAddresses'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_CustomerAddresses_UserId ON dbo.CustomerAddresses(UserId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MenuItems_CategoryId' AND object_id = OBJECT_ID(N'dbo.MenuItems'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_MenuItems_CategoryId ON dbo.MenuItems(CategoryId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MenuItemTags_TagId' AND object_id = OBJECT_ID(N'dbo.MenuItemTags'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_MenuItemTags_TagId ON dbo.MenuItemTags(TagId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_BranchMenuItems_ItemId' AND object_id = OBJECT_ID(N'dbo.BranchMenuItems'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_BranchMenuItems_ItemId ON dbo.BranchMenuItems(ItemId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MenuItemIngredients_IngredientId' AND object_id = OBJECT_ID(N'dbo.MenuItemIngredients'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_MenuItemIngredients_IngredientId ON dbo.MenuItemIngredients(IngredientId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_BranchInventory_IngredientId' AND object_id = OBJECT_ID(N'dbo.BranchInventory'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_BranchInventory_IngredientId ON dbo.BranchInventory(IngredientId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_InventoryTransactions_Branch_Ingredient' AND object_id = OBJECT_ID(N'dbo.InventoryTransactions'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_InventoryTransactions_Branch_Ingredient ON dbo.InventoryTransactions(BranchId, IngredientId, CreatedAt);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_CartItems_ItemId' AND object_id = OBJECT_ID(N'dbo.CartItems'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_CartItems_ItemId ON dbo.CartItems(ItemId);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_OrderStatusHistory_OrderId' AND object_id = OBJECT_ID(N'dbo.OrderStatusHistory'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_OrderStatusHistory_OrderId ON dbo.OrderStatusHistory(OrderId, ChangedAt);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Deliveries_Shipper_Status' AND object_id = OBJECT_ID(N'dbo.Deliveries'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Deliveries_Shipper_Status ON dbo.Deliveries(ShipperId, DeliveryStatus);
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ChatMessages_SessionId' AND object_id = OBJECT_ID(N'dbo.ChatMessages'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_ChatMessages_SessionId ON dbo.ChatMessages(SessionId, CreatedAt);
END
GO

PRINT N'-> Đã hoàn thành tạo toàn bộ Indexes.';
GO

-- ============================================================================
-- PHẦN 2: VIEWS
-- ============================================================================

-- View 1: vw_OrderSummary - Tổng hợp chi tiết đơn hàng
CREATE OR ALTER VIEW dbo.vw_OrderSummary
AS
SELECT 
    o.OrderId,
    o.OrderCode,
    o.CustomerId,
    u.FullName AS CustomerName,
    u.Phone AS CustomerPhone,
    o.BranchId,
    b.BranchCode,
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
    ISNULL(items.ItemCount, 0) AS ItemCount,
    ISNULL(items.TotalQuantity, 0) AS TotalQuantity,
    o.HandledBy,
    handler.FullName AS HandlerName,
    o.CreatedAt,
    o.PaidAt,
    o.CompletedAt
FROM dbo.Orders o
INNER JOIN dbo.Users u ON o.CustomerId = u.UserId
INNER JOIN dbo.Branches b ON o.BranchId = b.BranchId
LEFT JOIN dbo.Users handler ON o.HandledBy = handler.UserId
OUTER APPLY (
    SELECT 
        COUNT(1) AS ItemCount,
        SUM(oi.Quantity) AS TotalQuantity
    FROM dbo.OrderItems oi
    WHERE oi.OrderId = o.OrderId
) items;
GO
PRINT N'-> Đã tạo View dbo.vw_OrderSummary';
GO

-- View 2: vw_BranchLowStock - Cảnh báo nguyên liệu tồn dưới ngưỡng MinThreshold
CREATE OR ALTER VIEW dbo.vw_BranchLowStock
AS
SELECT 
    bi.BranchId,
    b.BranchCode,
    b.BranchName,
    bi.IngredientId,
    i.IngredientName,
    i.Unit,
    bi.QuantityOnHand,
    bi.MinThreshold,
    (bi.MinThreshold - bi.QuantityOnHand) AS DeficitQuantity,
    bi.UpdatedAt
FROM dbo.BranchInventory bi
INNER JOIN dbo.Branches b ON bi.BranchId = b.BranchId
INNER JOIN dbo.Ingredients i ON bi.IngredientId = i.IngredientId
WHERE bi.QuantityOnHand <= bi.MinThreshold
  AND i.IsActive = 1
  AND b.IsActive = 1;
GO
PRINT N'-> Đã tạo View dbo.vw_BranchLowStock';
GO

-- View 3: vw_BranchMenu - Thực đơn theo từng chi nhánh cùng giá bán hiệu lực
CREATE OR ALTER VIEW dbo.vw_BranchMenu
AS
SELECT 
    bmi.BranchId,
    b.BranchCode,
    b.BranchName,
    m.ItemId,
    m.CategoryId,
    c.CategoryName,
    m.ItemName,
    m.Description,
    m.ImageUrl,
    m.BasePrice,
    bmi.PriceOverride,
    ISNULL(bmi.PriceOverride, m.BasePrice) AS EffectivePrice,
    bmi.IsAvailable,
    m.IsVegetarian,
    m.SpicyLevel,
    m.Calories,
    m.PrepTimeMinutes
FROM dbo.BranchMenuItems bmi
INNER JOIN dbo.Branches b ON bmi.BranchId = b.BranchId
INNER JOIN dbo.MenuItems m ON bmi.ItemId = m.ItemId
INNER JOIN dbo.Categories c ON m.CategoryId = c.CategoryId
WHERE m.IsActive = 1 
  AND b.IsActive = 1 
  AND c.IsActive = 1;
GO
PRINT N'-> Đã tạo View dbo.vw_BranchMenu';
GO

-- View 4: vw_MenuItemPopularity - Thống kê độ phổ biến món ăn từ đơn COMPLETED (tổng và 30 ngày gần nhất)
CREATE OR ALTER VIEW dbo.vw_MenuItemPopularity
AS
SELECT 
    m.ItemId,
    m.ItemName,
    c.CategoryName,
    m.BasePrice,
    -- Toàn thời gian
    ISNULL(SUM(CASE WHEN o.Status = N'COMPLETED' THEN oi.Quantity ELSE 0 END), 0) AS TotalQuantitySold,
    ISNULL(COUNT(DISTINCT CASE WHEN o.Status = N'COMPLETED' THEN o.OrderId ELSE NULL END), 0) AS TotalOrdersCount,
    ISNULL(SUM(CASE WHEN o.Status = N'COMPLETED' THEN oi.LineTotal ELSE 0 END), 0) AS TotalRevenue,
    -- 30 ngày gần nhất
    ISNULL(SUM(CASE WHEN o.Status = N'COMPLETED' AND o.CreatedAt >= DATEADD(day, -30, SYSDATETIME()) THEN oi.Quantity ELSE 0 END), 0) AS QuantitySoldLast30Days,
    ISNULL(SUM(CASE WHEN o.Status = N'COMPLETED' AND o.CreatedAt >= DATEADD(day, -30, SYSDATETIME()) THEN oi.LineTotal ELSE 0 END), 0) AS RevenueLast30Days
FROM dbo.MenuItems m
INNER JOIN dbo.Categories c ON m.CategoryId = c.CategoryId
LEFT JOIN dbo.OrderItems oi ON m.ItemId = oi.ItemId
LEFT JOIN dbo.Orders o ON oi.OrderId = o.OrderId
WHERE m.IsActive = 1
GROUP BY m.ItemId, m.ItemName, c.CategoryName, m.BasePrice;
GO
PRINT N'-> Đã tạo View dbo.vw_MenuItemPopularity';
GO

-- View 5: vw_CustomerOrderHistory - Lịch sử đặt món của khách hàng (Input cho AI Chatbot & Recommender)
CREATE OR ALTER VIEW dbo.vw_CustomerOrderHistory
AS
SELECT 
    o.CustomerId AS UserId,
    u.FullName AS CustomerName,
    oi.ItemId,
    oi.ItemName,
    c.CategoryId,
    c.CategoryName,
    oi.Quantity,
    oi.UnitPrice,
    oi.LineTotal,
    m.IsVegetarian,
    m.SpicyLevel,
    m.Calories,
    o.OrderId,
    o.OrderCode,
    o.CreatedAt AS OrderedAt
FROM dbo.Orders o
INNER JOIN dbo.Users u ON o.CustomerId = u.UserId
INNER JOIN dbo.OrderItems oi ON o.OrderId = oi.OrderId
INNER JOIN dbo.MenuItems m ON oi.ItemId = m.ItemId
INNER JOIN dbo.Categories c ON m.CategoryId = c.CategoryId
WHERE o.Status = N'COMPLETED';
GO
PRINT N'-> Đã tạo View dbo.vw_CustomerOrderHistory';
GO

-- View 6: vw_BranchDailyRevenue - Doanh thu đơn COMPLETED theo chi nhánh, ngày và phương thức thanh toán
CREATE OR ALTER VIEW dbo.vw_BranchDailyRevenue
AS
SELECT 
    b.BranchId,
    b.BranchCode,
    b.BranchName,
    CAST(o.CreatedAt AS DATE) AS OrderDate,
    o.PaymentMethod,
    COUNT(1) AS CompletedOrderCount,
    SUM(o.Subtotal) AS TotalSubtotal,
    SUM(o.DeliveryFee) AS TotalDeliveryFee,
    SUM(o.DiscountAmount) AS TotalDiscountAmount,
    SUM(o.TotalAmount) AS TotalRevenue
FROM dbo.Orders o
INNER JOIN dbo.Branches b ON o.BranchId = b.BranchId
WHERE o.Status = N'COMPLETED'
GROUP BY 
    b.BranchId,
    b.BranchCode,
    b.BranchName,
    CAST(o.CreatedAt AS DATE),
    o.PaymentMethod;
GO
PRINT N'-> Đã tạo View dbo.vw_BranchDailyRevenue';
GO

-- View 7: vw_PaymentSummary - Tổng hợp thông tin thanh toán theo đơn
CREATE OR ALTER VIEW dbo.vw_PaymentSummary
AS
SELECT 
    p.PaymentId,
    p.OrderId,
    o.OrderCode,
    o.CustomerId,
    u.FullName AS CustomerName,
    p.Provider,
    p.Amount,
    p.Status AS PaymentStatus,
    p.TxnRef,
    p.ProviderTransactionNo,
    p.ResponseCode,
    p.BankCode,
    p.PaymentChannel,
    p.PaidAt,
    p.ExpiresAt,
    p.CreatedAt,
    p.UpdatedAt
FROM dbo.Payments p
INNER JOIN dbo.Orders o ON p.OrderId = o.OrderId
INNER JOIN dbo.Users u ON o.CustomerId = u.UserId;
GO
PRINT N'-> Đã tạo View dbo.vw_PaymentSummary';
GO

PRINT N'Hoàn tất script 03_create_indexes_views.sql. Đã tạo đầy đủ Indexes và 7 Views.';
GO
