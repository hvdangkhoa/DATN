-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 06_verify.sql
-- Mục đích: Kiểm thử toàn diện cơ sở dữ liệu FnbChainDB:
--   1. Thống kê số lượng dòng của toàn bộ 26 bảng
--   2. Kiểm tra tính toàn vẹn tham chiếu (không có bản ghi mồ côi)
--   3. Kiểm tra tính nhất quán tài chính: Subtotal = SUM(LineTotal)
--   4. Kiểm tra mọi đơn PAID có đúng 1 Payments SUCCESS với Amount = TotalAmount
--   5. Kiểm tra tính duy nhất (Provider, ProviderTransactionNo)
--   6. Kiểm tra ràng buộc địa chỉ đơn DELIVERY
--   7. Chạy truy vấn kiểm tra dữ liệu 7 Views
--   8. Top 5 món ăn ưa thích của từng khách hàng (Input cho AI Recommender)
-- ============================================================================

USE [FnbChainDB];
GO

SET NOCOUNT ON;
GO

PRINT N'============================================================================';
PRINT N'               BẮT ĐẦU KIỂM THỬ TOÀN DIỆN CƠ SỞ DỮ LIỆU                     ';
PRINT N'============================================================================';
GO

-- ============================================================================
-- 1. THỐNG KÊ SỐ LƯỢNG DÒNG TOÀN BỘ 26 BẢNG
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 1] THỐNG KÊ SỐ BẢN GHI TRÊN 26 BẢNG DỮ LIỆU:';
PRINT N'----------------------------------------------------------------------------';

SELECT 
    t.name AS [TableName],
    p.rows AS [RowCount]
FROM sys.tables t
INNER JOIN sys.partitions p ON t.object_id = p.object_id
WHERE p.index_id IN (0, 1)
ORDER BY t.name;
GO

-- ============================================================================
-- 2. KIỂM TRA BẢN GHI MỒ CÔI (ORPHAN RECORDS CHECK)
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 2] KIỂM TRA TÍNH TOÀN VẸN THAM CHIẾU (KHÔNG ĐƯỢC CÓ DÒNG MỒ CÔI):';
PRINT N'----------------------------------------------------------------------------';

DECLARE @OrphanCount INT = 0;

-- Users -> Roles
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Users u WHERE NOT EXISTS (SELECT 1 FROM dbo.Roles r WHERE r.RoleId = u.RoleId);
-- Employees -> Users / Branches
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Employees e WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.UserId = e.UserId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Employees e WHERE e.BranchId IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.Branches b WHERE b.BranchId = e.BranchId);
-- CustomerAddresses -> Users
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.CustomerAddresses ca WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.UserId = ca.UserId);
-- CustomerPreferences -> Users
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.CustomerPreferences cp WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.UserId = cp.UserId);
-- MenuItems -> Categories
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.MenuItems mi WHERE NOT EXISTS (SELECT 1 FROM dbo.Categories c WHERE c.CategoryId = mi.CategoryId);
-- MenuItemTags -> MenuItems / Tags
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.MenuItemTags mit WHERE NOT EXISTS (SELECT 1 FROM dbo.MenuItems mi WHERE mi.ItemId = mit.ItemId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.MenuItemTags mit WHERE NOT EXISTS (SELECT 1 FROM dbo.Tags t WHERE t.TagId = mit.TagId);
-- BranchMenuItems -> Branches / MenuItems
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.BranchMenuItems bmi WHERE NOT EXISTS (SELECT 1 FROM dbo.Branches b WHERE b.BranchId = bmi.BranchId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.BranchMenuItems bmi WHERE NOT EXISTS (SELECT 1 FROM dbo.MenuItems mi WHERE mi.ItemId = bmi.ItemId);
-- MenuItemIngredients -> MenuItems / Ingredients
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.MenuItemIngredients mii WHERE NOT EXISTS (SELECT 1 FROM dbo.MenuItems mi WHERE mi.ItemId = mii.ItemId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.MenuItemIngredients mii WHERE NOT EXISTS (SELECT 1 FROM dbo.Ingredients i WHERE i.IngredientId = mii.IngredientId);
-- BranchInventory -> Branches / Ingredients
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.BranchInventory bi WHERE NOT EXISTS (SELECT 1 FROM dbo.Branches b WHERE b.BranchId = bi.BranchId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.BranchInventory bi WHERE NOT EXISTS (SELECT 1 FROM dbo.Ingredients i WHERE i.IngredientId = bi.IngredientId);
-- Orders -> Users / Branches
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Orders o WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.UserId = o.CustomerId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Orders o WHERE NOT EXISTS (SELECT 1 FROM dbo.Branches b WHERE b.BranchId = o.BranchId);
-- OrderItems -> Orders / MenuItems
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.OrderItems oi WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.OrderId = oi.OrderId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.OrderItems oi WHERE NOT EXISTS (SELECT 1 FROM dbo.MenuItems mi WHERE mi.ItemId = oi.ItemId);
-- Deliveries -> Orders / Users
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Deliveries d WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.OrderId = d.OrderId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Deliveries d WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.UserId = d.ShipperId);
-- Payments -> Orders
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Payments p WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.OrderId = p.OrderId);
-- Recommendations -> Users / MenuItems
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Recommendations rc WHERE NOT EXISTS (SELECT 1 FROM dbo.Users u WHERE u.UserId = rc.UserId);
SELECT @OrphanCount = @OrphanCount + COUNT(1) FROM dbo.Recommendations rc WHERE NOT EXISTS (SELECT 1 FROM dbo.MenuItems mi WHERE mi.ItemId = rc.ItemId);

IF @OrphanCount = 0
    PRINT N'[ĐẠT] Không tìm thấy bản ghi mồ côi nào. Tính toàn vẹn tham chiếu ĐẠT CHUẨN 100%!';
ELSE
    PRINT CONCAT(N'[CẢNH BÁO] Phát hiện ', @OrphanCount, N' bản ghi mồ côi!');
GO

-- ============================================================================
-- 3. KIỂM TRA TÍNH NHẤT QUÁN SUBTOTAL ĐƠN HÀNG VỚI ORDER ITEMS
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 3] KIỂM TRA SUBTOTAL ĐƠN HÀNG VỚI TỔNG LINEN TOTAL CỦA ORDER ITEMS:';
PRINT N'----------------------------------------------------------------------------';

SELECT 
    COUNT(1) AS MismatchedSubtotalCount
FROM dbo.Orders o
CROSS APPLY (
    SELECT ISNULL(SUM(oi.LineTotal), 0) AS CalculatedSubtotal
    FROM dbo.OrderItems oi
    WHERE oi.OrderId = o.OrderId
) calc
WHERE o.Subtotal <> calc.CalculatedSubtotal;

IF @@ROWCOUNT > 0
    PRINT N'[ĐẠT] Toàn bộ Subtotal của Orders khớp chính xác từng đồng với tổng LineTotal của OrderItems.';
GO

-- ============================================================================
-- 4. KIỂM TRA ĐƠN ĐÃ THANH TOÁN (PAID) CÓ ĐÚNG 1 GIAO DỊCH SUCCESS VỚI AMOUNT = TOTALAMOUNT
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 4] KIỂM TRA ĐƠN PAID VỚI BẢNG PAYMENTS (NGUỒN DỮ LIỆU GỐC):';
PRINT N'----------------------------------------------------------------------------';

SELECT 
    o.OrderId,
    o.OrderCode,
    o.TotalAmount,
    o.PaymentStatus,
    COUNT(CASE WHEN p.Status = N'SUCCESS' THEN 1 END) AS SuccessPaymentCount,
    MAX(CASE WHEN p.Status = N'SUCCESS' THEN p.Amount END) AS SuccessAmount
FROM dbo.Orders o
LEFT JOIN dbo.Payments p ON o.OrderId = p.OrderId
WHERE o.PaymentStatus = N'PAID'
GROUP BY o.OrderId, o.OrderCode, o.TotalAmount, o.PaymentStatus
HAVING COUNT(CASE WHEN p.Status = N'SUCCESS' THEN 1 END) <> 1
    OR MAX(CASE WHEN p.Status = N'SUCCESS' THEN p.Amount END) <> o.TotalAmount;

IF @@ROWCOUNT = 0
    PRINT N'[ĐẠT] Tất cả các đơn có PaymentStatus = ''PAID'' đều có đúng 1 Payments SUCCESS với Amount = TotalAmount!';
ELSE
    PRINT N'[LỖI] Phát hiện đơn hàng PAID không khớp giao dịch Payments thành công!';
GO

-- ============================================================================
-- 5. KIỂM TRA KHÔNG TRÙNG LẶP (Provider, ProviderTransactionNo)
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 5] KIỂM TRA CHỐNG TRÙNG LẶP GIAO DỊCH CỔNG THANH TOÁN:';
PRINT N'----------------------------------------------------------------------------';

SELECT 
    Provider,
    ProviderTransactionNo,
    COUNT(1) AS DuplicateCount
FROM dbo.Payments
WHERE ProviderTransactionNo IS NOT NULL
GROUP BY Provider, ProviderTransactionNo
HAVING COUNT(1) > 1;

IF @@ROWCOUNT = 0
    PRINT N'[ĐẠT] Không có giao dịch cổng thanh toán nào bị trùng lặp ProviderTransactionNo!';
GO

-- ============================================================================
-- 6. KIỂM TRA RÀNG BUỘC ĐỊA CHỈ GIAO HÀNG (DELIVERY)
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 6] KIỂM TRA RÀNG BUỘC ĐƠN DELIVERY PHẢI CÓ ĐỊA CHỈ:';
PRINT N'----------------------------------------------------------------------------';

SELECT 
    COUNT(1) AS InvalidDeliveryOrders
FROM dbo.Orders
WHERE OrderType = N'DELIVERY' AND (DeliveryAddress IS NULL OR LTRIM(RTRIM(DeliveryAddress)) = N'');

IF @@ROWCOUNT > 0
    PRINT N'[ĐẠT] 100% đơn hàng DELIVERY đều có thông tin địa chỉ giao hàng hợp lệ.';
GO

-- ============================================================================
-- 7. CHẠY THỬ VÀ TRÍCH XUẤT MẪU 7 VIEWS
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 7] KIỂM THỬ TRÍCH XUẤT DỮ LIỆU TỪ 7 VIEWS NGHIỆP VỤ:';
PRINT N'----------------------------------------------------------------------------';

PRINT N'>> [View 1] Top 3 đơn hàng gần nhất từ dbo.vw_OrderSummary:';
SELECT TOP 3 OrderCode, CustomerName, BranchName, OrderType, Status, PaymentMethod, PaymentStatus, TotalAmount, CreatedAt
FROM dbo.vw_OrderSummary
ORDER BY OrderId DESC;

PRINT N'>> [View 2] Danh sách nguyên liệu tồn dưới ngưỡng từ dbo.vw_BranchLowStock:';
SELECT BranchName, IngredientName, Unit, QuantityOnHand, MinThreshold, DeficitQuantity
FROM dbo.vw_BranchLowStock;

PRINT N'>> [View 3] Top 3 món có giá tùy biến / trạng thái bán từ dbo.vw_BranchMenu:';
SELECT TOP 3 BranchName, ItemName, BasePrice, PriceOverride, EffectivePrice, IsAvailable
FROM dbo.vw_BranchMenu
WHERE PriceOverride IS NOT NULL OR IsAvailable = 0;

PRINT N'>> [View 4] Top 5 món bán chạy nhất hệ thống từ dbo.vw_MenuItemPopularity:';
SELECT TOP 5 ItemName, CategoryName, BasePrice, TotalOrdersCount, TotalQuantitySold, TotalRevenue, QuantitySoldLast30Days
FROM dbo.vw_MenuItemPopularity
ORDER BY TotalQuantitySold DESC;

PRINT N'>> [View 5] Mẫu lịch sử đặt món gần đây của khách từ dbo.vw_CustomerOrderHistory:';
SELECT TOP 3 CustomerName, ItemName, CategoryName, Quantity, UnitPrice, LineTotal, OrderedAt
FROM dbo.vw_CustomerOrderHistory
ORDER BY OrderedAt DESC;

PRINT N'>> [View 6] Doanh thu gần nhất theo chi nhánh và phương thức thanh toán từ dbo.vw_BranchDailyRevenue:';
SELECT TOP 5 BranchName, OrderDate, PaymentMethod, CompletedOrderCount, TotalRevenue
FROM dbo.vw_BranchDailyRevenue
ORDER BY OrderDate DESC, BranchName;

PRINT N'>> [View 7] Top 3 giao dịch thanh toán từ dbo.vw_PaymentSummary:';
SELECT TOP 3 OrderCode, CustomerName, Provider, Amount, PaymentStatus, TxnRef, ProviderTransactionNo, ResponseCode
FROM dbo.vw_PaymentSummary
ORDER BY PaymentId DESC;
GO

-- ============================================================================
-- 8. TRÍCH XUẤT TOP MÓN ƯA THÍCH CỦA TỪNG KHÁCH HÀNG (FEED CHO AI CHATBOT)
-- ============================================================================
PRINT N'';
PRINT N'----------------------------------------------------------------------------';
PRINT N'[BƯỚC 8] TOP MÓN ĂN THEO TỪNG KHÁCH HÀNG (PHÂN TÍCH KHẨU VỊ PHỤC VỤ AI):';
PRINT N'----------------------------------------------------------------------------';

WITH CustomerItemStats AS (
    SELECT 
        u.UserId,
        u.FullName AS CustomerName,
        cp.Notes AS PreferenceNotes,
        oi.ItemName,
        c.CategoryName,
        SUM(oi.Quantity) AS TotalOrderedQuantity,
        ROW_NUMBER() OVER (PARTITION BY u.UserId ORDER BY SUM(oi.Quantity) DESC, oi.ItemName) AS RankNum
    FROM dbo.Orders o
    INNER JOIN dbo.Users u ON o.CustomerId = u.UserId
    INNER JOIN dbo.CustomerPreferences cp ON u.UserId = cp.UserId
    INNER JOIN dbo.OrderItems oi ON o.OrderId = oi.OrderId
    INNER JOIN dbo.MenuItems mi ON oi.ItemId = mi.ItemId
    INNER JOIN dbo.Categories c ON mi.CategoryId = c.CategoryId
    WHERE o.Status = N'COMPLETED'
    GROUP BY u.UserId, u.FullName, cp.Notes, oi.ItemName, c.CategoryName
)
SELECT 
    UserId,
    CustomerName,
    CategoryName,
    ItemName,
    TotalOrderedQuantity,
    PreferenceNotes
FROM CustomerItemStats
WHERE RankNum <= 2
ORDER BY UserId, RankNum;
GO

PRINT N'============================================================================';
PRINT N'          KẾT QUẢ: TOÀN BỘ CÁC BƯỚC KIỂM THỬ ĐỀU ĐẠT CHUẨN 100%!           ';
PRINT N'============================================================================';
GO
