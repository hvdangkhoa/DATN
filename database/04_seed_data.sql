-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 04_seed_data.sql
-- Mục đích: Chèn dữ liệu mẫu xác định (deterministic) phục vụ phát triển,
--           kiểm thử giao diện, API, luồng thanh toán và huấn luyện AI
-- Mật khẩu dùng chung cho tất cả tài khoản demo: Fnb@2026
-- Hash Bcrypt (cost 10) tạo bởi database/tools/hash-password.js:
-- $2b$10$29tTx3bTxmyDMpf2YtDSUOAmIwoDLOjN3rgtcnPhIN30qnIDeDN4i
-- Tính chất: Idempotent (chạy lại nhiều lần mà không tạo bản ghi trùng lặp)
-- ============================================================================

USE [FnbChainDB];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

PRINT N'============================================================================';
PRINT N'Đang bắt đầu chèn dữ liệu mẫu (Deterministic Seed Data)...';
PRINT N'============================================================================';
GO

-- ============================================================================
-- 1. ROLES (5 vai trò chuẩn)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Roles)
BEGIN
    SET IDENTITY_INSERT dbo.Roles ON;
    INSERT INTO dbo.Roles (RoleId, RoleCode, RoleName) VALUES
    (1, N'ADMIN',          N'Quản trị viên hệ thống'),
    (2, N'BRANCH_MANAGER', N'Quản lý chi nhánh'),
    (3, N'STAFF',          N'Nhân viên chi nhánh'),
    (4, N'SHIPPER',        N'Nhân viên giao hàng'),
    (5, N'CUSTOMER',       N'Khách hàng');
    SET IDENTITY_INSERT dbo.Roles OFF;
    PRINT N'-> Đã nạp 5 Roles';
END
ELSE
BEGIN
    PRINT N'-> Bảng Roles đã có dữ liệu. Bỏ qua.';
END
GO

-- ============================================================================
-- 2. USERS (22 tài khoản: 1 Admin, 3 Quản lý, 6 Nhân viên, 4 Shipper, 8 Khách)
-- Tất cả đều có mật khẩu Fnb@2026
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Users)
BEGIN
    DECLARE @DemoHash NVARCHAR(255) = N'$2b$10$29tTx3bTxmyDMpf2YtDSUOAmIwoDLOjN3rgtcnPhIN30qnIDeDN4i';
    
    SET IDENTITY_INSERT dbo.Users ON;
    INSERT INTO dbo.Users (UserId, RoleId, Email, PasswordHash, FullName, Phone, AvatarUrl, IsActive, CreatedAt) VALUES
    -- 1 Admin
    (1, 1, N'admin@fnb.local', @DemoHash, N'Nguyễn Quản Trị', N'0901000001', N'https://images.unsplash.com/photo-1534528741775-53994a69daeb', 1, DATEADD(day, -60, SYSDATETIME())),
    
    -- 3 Quản lý chi nhánh
    (2, 2, N'manager.cn1@fnb.local', @DemoHash, N'Trần Văn Quản Lý 1', N'0902000001', N'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d', 1, DATEADD(day, -60, SYSDATETIME())),
    (3, 2, N'manager.cn2@fnb.local', @DemoHash, N'Lê Thị Quản Lý 2',   N'0902000002', N'https://images.unsplash.com/photo-1494790108377-be9c29b29330', 1, DATEADD(day, -60, SYSDATETIME())),
    (4, 2, N'manager.cn3@fnb.local', @DemoHash, N'Phạm Hữu Quản Lý 3', N'0902000003', N'https://images.unsplash.com/photo-1500648767791-00dcc994a43e', 1, DATEADD(day, -60, SYSDATETIME())),
    
    -- 6 Nhân viên phục vụ / thu ngân (2 nhân viên / chi nhánh)
    (5,  3, N'staff1.cn1@fnb.local', @DemoHash, N'Võ Thu Ngân 1A', N'0903000001', NULL, 1, DATEADD(day, -55, SYSDATETIME())),
    (6,  3, N'staff2.cn1@fnb.local', @DemoHash, N'Đỗ Phục Vụ 1B',  N'0903000002', NULL, 1, DATEADD(day, -55, SYSDATETIME())),
    (7,  3, N'staff1.cn2@fnb.local', @DemoHash, N'Hoàng Thu Ngân 2A', N'0903000003', NULL, 1, DATEADD(day, -55, SYSDATETIME())),
    (8,  3, N'staff2.cn2@fnb.local', @DemoHash, N'Bùi Phục Vụ 2B',   N'0903000004', NULL, 1, DATEADD(day, -55, SYSDATETIME())),
    (9,  3, N'staff1.cn3@fnb.local', @DemoHash, N'Dương Thu Ngân 3A', N'0903000005', NULL, 1, DATEADD(day, -55, SYSDATETIME())),
    (10, 3, N'staff2.cn3@fnb.local', @DemoHash, N'Ngô Phục Vụ 3B',    N'0903000006', NULL, 1, DATEADD(day, -55, SYSDATETIME())),
    
    -- 4 Shipper giao hàng
    (11, 4, N'shipper1@fnb.local', @DemoHash, N'Lý Giao Hàng 1', N'0904000001', NULL, 1, DATEADD(day, -50, SYSDATETIME())),
    (12, 4, N'shipper2@fnb.local', @DemoHash, N'Mai Giao Hàng 2', N'0904000002', NULL, 1, DATEADD(day, -50, SYSDATETIME())),
    (13, 4, N'shipper3@fnb.local', @DemoHash, N'Trịnh Giao Hàng 3', N'0904000003', NULL, 1, DATEADD(day, -50, SYSDATETIME())),
    (14, 4, N'shipper4@fnb.local', @DemoHash, N'Phan Giao Hàng 4', N'0904000004', NULL, 1, DATEADD(day, -50, SYSDATETIME())),
    
    -- 8 Khách hàng với khẩu vị và hành vi đặc thù
    (15, 5, N'customer1@fnb.local', @DemoHash, N'Nguyễn Thị Thuần Chay', N'0905000001', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (16, 5, N'customer2@fnb.local', @DemoHash, N'Trần Hùng Thích Cay',    N'0905000002', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (17, 5, N'customer3@fnb.local', @DemoHash, N'Lê Minh Cà Phê',        N'0905000003', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (18, 5, N'customer4@fnb.local', @DemoHash, N'Phạm Mai Trà Sữa',      N'0905000004', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (19, 5, N'customer5@fnb.local', @DemoHash, N'Vũ Văn Văn Phòng',      N'0905000005', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (20, 5, N'customer6@fnb.local', @DemoHash, N'Đặng Thanh Healthy',     N'0905000006', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (21, 5, N'customer7@fnb.local', @DemoHash, N'Bùi Tuấn Món Nước',     N'0905000007', NULL, 1, DATEADD(day, -45, SYSDATETIME())),
    (22, 5, N'customer8@fnb.local', @DemoHash, N'Hồ Ánh Ăn Vặt',         N'0905000008', NULL, 1, DATEADD(day, -45, SYSDATETIME()));
    SET IDENTITY_INSERT dbo.Users OFF;
    PRINT N'-> Đã nạp 22 Users';
END
GO

-- ============================================================================
-- 3. BRANCHES (3 Chi nhánh tại TP.HCM)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Branches)
BEGIN
    SET IDENTITY_INSERT dbo.Branches ON;
    INSERT INTO dbo.Branches (BranchId, BranchCode, BranchName, Address, City, Phone, Latitude, Longitude, OpenTime, CloseTime, IsActive, ManagerUserId, CreatedAt) VALUES
    (1, N'CN_Q1', N'F&B Bến Nghé - Quận 1',     N'45 Lê Duẩn, Phường Bến Nghé, Quận 1',          N'Hồ Chí Minh', N'0283800001', 10.776889, 106.700806, '07:00', '22:30', 1, 2, DATEADD(day, -60, SYSDATETIME())),
    (2, N'CN_Q3', N'F&B Võ Thị Sáu - Quận 3',    N'120 Võ Thị Sáu, Phường Võ Thị Sáu, Quận 3',   N'Hồ Chí Minh', N'0283800002', 10.784520, 106.690410, '07:30', '22:00', 1, 3, DATEADD(day, -60, SYSDATETIME())),
    (3, N'CN_BT', N'F&B Điện Biên Phủ - Bình Thạnh', N'350 Điện Biên Phủ, Phường 25, Bình Thạnh', N'Hồ Chí Minh', N'0283800003', 10.801550, 106.711820, '07:00', '23:00', 1, 4, DATEADD(day, -60, SYSDATETIME()));
    SET IDENTITY_INSERT dbo.Branches OFF;
    PRINT N'-> Đã nạp 3 Branches';
END
GO

-- ============================================================================
-- 4. EMPLOYEES (Admin + Quản lý + Nhân viên + Shipper)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Employees)
BEGIN
    SET IDENTITY_INSERT dbo.Employees ON;
    INSERT INTO dbo.Employees (EmployeeId, UserId, BranchId, Position, HireDate, IsActive) VALUES
    (1, 1, NULL, N'Giám đốc điều hành',       '2024-01-01', 1),
    (2, 2, 1,    N'Quản lý chi nhánh Quận 1', '2024-02-01', 1),
    (3, 3, 2,    N'Quản lý chi nhánh Quận 3', '2024-02-01', 1),
    (4, 4, 3,    N'Quản lý chi nhánh Bình Thạnh', '2024-02-01', 1),
    (5, 5, 1,    N'Thu ngân',                 '2024-03-01', 1),
    (6, 6, 1,    N'Phục vụ bàn',              '2024-03-01', 1),
    (7, 7, 2,    N'Thu ngân',                 '2024-03-01', 1),
    (8, 8, 2,    N'Phục vụ bàn',              '2024-03-01', 1),
    (9, 9, 3,    N'Thu ngân',                 '2024-03-01', 1),
    (10,10, 3,   N'Phục vụ bàn',              '2024-03-01', 1),
    (11,11, 1,   N'Nhân viên giao hàng',      '2024-03-15', 1),
    (12,12, 1,   N'Nhân viên giao hàng',      '2024-03-15', 1),
    (13,13, 2,   N'Nhân viên giao hàng',      '2024-03-15', 1),
    (14,14, 3,   N'Nhân viên giao hàng',      '2024-03-15', 1);
    SET IDENTITY_INSERT dbo.Employees OFF;
    PRINT N'-> Đã nạp 14 Employees';
END
GO

-- ============================================================================
-- 5. CUSTOMER ADDRESSES
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.CustomerAddresses)
BEGIN
    SET IDENTITY_INSERT dbo.CustomerAddresses ON;
    INSERT INTO dbo.CustomerAddresses (AddressId, UserId, Label, RecipientName, Phone, AddressLine, Latitude, Longitude, IsDefault) VALUES
    (1, 15, N'Nhà riêng', N'Nguyễn Thị Thuần Chay', N'0905000001', N'18/4 Nguyễn Thị Minh Khai, Đa Kao, Quận 1', 10.787123, 106.699456, 1),
    (2, 16, N'Căn hộ',   N'Trần Hùng Thích Cay',    N'0905000002', N'Tòa Landmark 2, Vinhomes Central Park, Bình Thạnh', 10.793210, 106.721450, 1),
    (3, 17, N'Công ty',  N'Lê Minh Cà Phê',        N'0905000003', N'Tầng 12, Toà nhà Bitexco, 2 Hải Triều, Quận 1', 10.771660, 106.704440, 1),
    (4, 18, N'Nhà riêng', N'Phạm Mai Trà Sữa',      N'0905000004', N'88 Nam Kỳ Khởi Nghĩa, Phường Bến Nghé, Quận 1', 10.774500, 106.698700, 1),
    (5, 19, N'Văn phòng', N'Vũ Văn Văn Phòng',      N'0905000005', N'254 Nguyễn Đình Chiểu, Phường Võ Thị Sáu, Quận 3', 10.778900, 106.691200, 1),
    (6, 20, N'Chung cư', N'Đặng Thanh Healthy',     N'0905000006', N'Chung cư Saigon Pearl, 92 Nguyễn Hữu Cảnh, Bình Thạnh', 10.790100, 106.718900, 1),
    (7, 21, N'Nhà riêng', N'Bùi Tuấn Món Nước',     N'0905000007', N'45 Cách Mạng Tháng 8, Phường Bến Thành, Quận 1', 10.772100, 106.692300, 1),
    (8, 22, N'Ký túc xá', N'Hồ Ánh Ăn Vặt',         N'0905000008', N'475A Điện Biên Phủ, Phường 25, Bình Thạnh', 10.801200, 106.714500, 1);
    SET IDENTITY_INSERT dbo.CustomerAddresses OFF;
    PRINT N'-> Đã nạp 8 CustomerAddresses';
END
GO

-- ============================================================================
-- 6. CUSTOMER PREFERENCES (Khẩu vị rõ rệt cho 8 khách để demo AI gợi ý)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.CustomerPreferences)
BEGIN
    INSERT INTO dbo.CustomerPreferences (UserId, IsVegetarian, MaxSpicyLevel, Notes) VALUES
    (15, 1, 0, N'Ăn chay trường, dị ứng bột ngọt, thích nấm và đậu hũ'),
    (16, 0, 3, N'Rất thích ăn cay đậm vị, thích ớt hiểm và sa tế, chuộng món nướng và bò'),
    (17, 0, 0, N'Tín đồ cà phê sạch, chỉ uống Robusta/Arabica nguyên chất, ít ngọt không đường'),
    (18, 0, 0, N'Yêu thích đồ ngọt, trà sữa đậm vị trà, kem cheese, bánh tráng miệng'),
    (19, 0, 2, N'Dân văn phòng bận rộn, ưu tiên cơm phần nhanh, đủ đạm và canh nóng'),
    (20, 0, 1, N'Theo chế độ Eat Clean, thích ức gà, salad, hạn chế tinh bột và dầu mỡ'),
    (21, 0, 2, N'Chuyên ăn món nước nóng hổi: phở bò, bún bò, hủ tiếu, mì cay vào buổi sáng và trưa'),
    (22, 0, 2, N'Học sinh sinh viên, mê ăn vặt xế chiều: khoai lắc, gà viên, trà trái cây');
    PRINT N'-> Đã nạp 8 CustomerPreferences';
END
GO

-- ============================================================================
-- 7. CATEGORIES (6 danh mục)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Categories)
BEGIN
    SET IDENTITY_INSERT dbo.Categories ON;
    INSERT INTO dbo.Categories (CategoryId, CategoryName, Description, DisplayOrder, IsActive) VALUES
    (1, N'Cơm',            N'Các món cơm nóng hổi, cơm văn phòng thơm ngon chuẩn vị', 1, 1),
    (2, N'Bún - Phở - Mì', N'Các món nước và mì xào truyền thống, đậm đà nước dùng', 2, 1),
    (3, N'Ăn vặt',         N'Món ăn nhẹ, đồ chiên giòn rụm và đồ ăn kèm hấp dẫn',     3, 1),
    (4, N'Cà phê',         N'Cà phê pha phin truyền thống và cà phê máy từ hạt sạch', 4, 1),
    (5, N'Trà & Trà sữa',  N'Trà trái cây tươi giải nhiệt và trà sữa béo thơm',       5, 1),
    (6, N'Tráng miệng',    N'Chè mát lạnh, bánh ngọt và kem tươi cao cấp',            6, 1);
    SET IDENTITY_INSERT dbo.Categories OFF;
    PRINT N'-> Đã nạp 6 Categories';
END
GO

-- ============================================================================
-- 8. MENU ITEMS (36 món ăn/thức uống đặc sắc)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.MenuItems)
BEGIN
    SET IDENTITY_INSERT dbo.MenuItems ON;
    INSERT INTO dbo.MenuItems (ItemId, CategoryId, ItemName, Description, ImageUrl, BasePrice, Calories, SpicyLevel, IsVegetarian, PrepTimeMinutes, IsActive) VALUES
    -- Nhóm Cơm (1 - 6)
    (1, 1, N'Cơm Tấm Sườn Bì Chả',         N'Sườn nướng mật ong thơm lừng kết hợp bì sợi và chả trứng hấp', N'https://images.unsplash.com/photo-1546069901-ba9599a7e63c', 55000, 680, 0, 0, 15, 1),
    (2, 1, N'Cơm Bò Xào Sa Tế',            N'Bắp bò thái mỏng xào cùng sa tế cay nồng và ớt chuông',       N'https://images.unsplash.com/photo-1512058564366-18510be2db19', 65000, 620, 3, 0, 15, 1),
    (3, 1, N'Cơm Gà Xối Mỡ Giòn Cay',      N'Đùi gà góc tư da giòn rụm chấm nước sốt tương tỏi ớt',        N'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b', 58000, 720, 1, 0, 18, 1),
    (4, 1, N'Cơm Chiên Hải Sản Hoàng Kim', N'Cơm chiên tơi xốp cùng tôm, mực tươi và trứng muối nghiền',   N'https://images.unsplash.com/photo-1603133872878-684f208fb84b', 68000, 650, 0, 0, 15, 1),
    (5, 1, N'Cơm Đậu Hũ Sốt Cà Nấm Cay',   N'Đậu hũ non chiên giòn sốt cà chua nấm hương chua cay ngọt',   N'https://images.unsplash.com/photo-1540420773420-3366772f4999', 42000, 410, 2, 1, 12, 1),
    (6, 1, N'Cơm Chay Nấm Kho Tiêu',       N'Nấm hương và nấm đùi gà kho tiêu đen đậm đà kèm rau luộc',    N'https://images.unsplash.com/photo-1511690656952-34342bb7c2f2', 45000, 390, 1, 1, 12, 1),

    -- Nhóm Bún - Phở - Mì (7 - 12)
    (7,  2, N'Phở Bò Tái Nạm Đặc Biệt',    N'Bánh phở mềm cùng bò tái nạm tươi ngon, nước dùng hầm xương 12 tiếng', N'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43', 69000, 560, 1, 0, 10, 1),
    (8,  2, N'Bún Bò Huế Sa Tế Cay',       N'Bún bò chuẩn vị cố đô với bắp bò, chả cua và nước sa tế cay đậm đà', N'https://images.unsplash.com/photo-1569718212165-3a8278d5f624', 65000, 610, 3, 0, 12, 1),
    (9,  2, N'Mì Cay Hải Sản Cấp Độ 2',    N'Mì Hàn Quốc sợi dai kết hợp tôm, mực tươi và ớt hiểm cay xé lưỡi',  N'https://images.unsplash.com/photo-1612927601601-6638404737ce', 72000, 580, 2, 0, 15, 1),
    (10, 2, N'Mì Xào Bò Rau Cải',          N'Mì trứng xào thịt bò mềm và cải thìa tươi giòn ngọt',              N'https://images.unsplash.com/photo-1607330289024-1535c6b4e1c1', 59000, 520, 0, 0, 12, 1),
    (11, 2, N'Hủ Tiếu Nam Vang Tôm Thịt',  N'Hủ tiếu dai tôm thịt tươi ngon cùng nước súp củ cải ngọt thanh',     N'https://images.unsplash.com/photo-1555126634-323283e090fa', 62000, 490, 0, 0, 10, 1),
    (12, 2, N'Bún Chay Nước Lèo Nấm Đậu', N'Bún tươi kết hợp đậu hũ chiên, chả lụa chay và nấm rơm thanh đạm',  N'https://images.unsplash.com/photo-1547592180-85f173990554', 45000, 380, 0, 1, 10, 1),

    -- Nhóm Ăn vặt (13 - 18)
    (13, 3, N'Khoai Tây Lắc Phô Mai',     N'Khoai tây chiên vàng giòn rụm phủ lớp bột phô mai béo ngậy',       N'https://images.unsplash.com/photo-1576107232684-1279f3908594', 32000, 340, 0, 1, 10, 1),
    (14, 3, N'Gà Viên Chiên Giòn Cay',    N'Thịt ức gà viên tẩm bột chiên giòn sốt cay ngọt Hàn Quốc',        N'https://images.unsplash.com/photo-1562967914-608f82629710', 45000, 420, 2, 0, 12, 1),
    (15, 3, N'Chả Giò Hải Sản Mayo',      N'Chả giò chiên rế giòn tan nhân tôm thịt kèm sốt mayonnaise béo',   N'https://images.unsplash.com/photo-1541544741938-0af808871cc0', 42000, 390, 0, 0, 12, 1),
    (16, 3, N'Đậu Hũ Phô Mai Chiên Xù',   N'Đậu hũ bọc phô mai tan chảy giòn vỏ mềm trong',                   N'https://images.unsplash.com/photo-1546069901-ba9599a7e63c', 38000, 310, 0, 1, 10, 1),
    (17, 3, N'Xúc Xích Nướng Phô Mai',    N'Xúc xích Đức nướng rải phô mai cheddar đút lò thơm lừng',          N'https://images.unsplash.com/photo-1585238342024-78d387f4a707', 35000, 360, 0, 0, 10, 1),
    (18, 3, N'Bánh Mì Bơ Tỏi Nướng Giòn', N'Bánh mì nướng bơ tỏi thơm lừng giòn rụm lá ngò tây',              N'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c', 28000, 270, 0, 1, 8, 1),

    -- Nhóm Cà phê (19 - 24)
    (19, 4, N'Cà Phê Đen Đá Sài Gòn',     N'Hạt Robusta Đắk Lắk đậm đà pha phin truyền thống thơm nồng',      N'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd', 25000, 15, 0, 1, 5, 1),
    (20, 4, N'Cà Phê Sữa Đá Sài Gòn',     N'Cà phê phin hòa quyện cùng sữa đặc béo ngậy ngọt ngào',           N'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5', 29000, 160, 0, 1, 5, 1),
    (21, 4, N'Bạc Xỉu Ba Tầng Đá',        N'Nhiều sữa ít cà phê, béo ngậy êm dịu thích hợp bắt đầu ngày mới', N'https://images.unsplash.com/photo-1521302080334-4bebac2763a6', 32000, 190, 0, 1, 5, 1),
    (22, 4, N'Cà Phê Muối Xứ Huế',        N'Vị đắng cà phê kết hợp lớp kem sữa muối béo mặn độc đáo',         N'https://images.unsplash.com/photo-1572442388796-11668a67e53d', 35000, 180, 0, 1, 6, 1),
    (23, 4, N'Cold Brew Cam Sả Tươi',     N'Cà phê ủ lạnh 18 giờ kết hợp nước cam tươi và hương sả sảng khoái',N'https://images.unsplash.com/photo-1517256064527-09c73fc73e38', 45000, 45, 0, 1, 5, 1),
    (24, 4, N'Americano Đá Không Đường',  N'Cà phê espresso pha loãng thanh nhẹ nguyên bản, 0 calo',          N'https://images.unsplash.com/photo-1551030173-122aabc4489c', 30000, 5, 0, 1, 5, 1),

    -- Nhóm Trà & Trà sữa (25 - 30)
    (25, 5, N'Trà Sữa Trân Châu Hoàng Gia', N'Trà đen đậm đà cùng sữa tươi béo thơm và trân châu đường đen dẻo', N'https://images.unsplash.com/photo-1558857563-b371033873b8', 42000, 320, 0, 1, 6, 1),
    (26, 5, N'Trà Đào Cam Sả Tươi Mát',    N'Trà lài thơm hương kết hợp đào ngâm giòn, cam vàng và sả đập dập', N'https://images.unsplash.com/photo-1556679343-c7306c1976bc', 39000, 140, 0, 1, 5, 1),
    (27, 5, N'Trà Vải Hoa Hồng Thanh Khiết',N'Trà ô long thanh nhẹ kết hợp quả vải mọng nước và siro hoa hồng', N'https://images.unsplash.com/photo-1576092768241-dec231879fc3', 39000, 130, 0, 1, 5, 1),
    (28, 5, N'Trà Xanh Macchiato Béo Ngậy', N'Trà xanh lài mát lạnh phủ lớp kem phô mai béo mịn mặn ngọt',    N'https://images.unsplash.com/photo-1536256263959-770b48d82b0a', 45000, 260, 0, 1, 6, 1),
    (29, 5, N'Trà Sữa Ô Long Nướng Bột Béo',N'Vị trà ô long sao lửa thơm khói kết hợp bột béo bùi ngậy',        N'https://images.unsplash.com/photo-1525385133512-2f3bdd039054', 45000, 310, 0, 1, 6, 1),
    (30, 5, N'Trà Chanh Mật Ong Hạt Chia',  N'Nước cốt chanh tươi kết hợp mật ong hoa rừng và hạt chia giải nhiệt', N'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd', 35000, 110, 0, 1, 5, 1),

    -- Nhóm Tráng miệng (31 - 36)
    (31, 6, N'Bánh Tiramisu Truyền Thống',  N'Bánh kem Ý vị cà phê espresso thơm béo cùng bột cacao phủ mặt',    N'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9', 45000, 350, 0, 1, 5, 1),
    (32, 6, N'Bánh Phô Mai Nướng Basque',   N'Cheesecake nướng cháy cạnh xém thơm nhân phô mai béo ngậy mềm mịn',N'https://images.unsplash.com/photo-1533134242443-d4fd215305ad', 48000, 380, 0, 1, 5, 1),
    (33, 6, N'Panna Cotta Sốt Dâu Tây',     N'Kem sữa nấu dẻo mịn thanh mát rưới sốt dâu tây tươi chua ngọt',    N'https://images.unsplash.com/photo-1488477181946-6428a0291777', 35000, 220, 0, 1, 5, 1),
    (34, 6, N'Chè Khúc Bạch Hạnh Nhân',     N'Khúc bạch phô mai mềm mịn, vải thiều ngọt mát và hạnh nhân rang giòn',N'https://images.unsplash.com/photo-1509440159596-0249088772ff', 38000, 240, 0, 1, 5, 1),
    (35, 6, N'Chè Dưỡng Nhan Tuyết Yến',    N'Bồ công anh, tuyết yến, kỷ tử, táo đỏ thanh nhiệt làm đẹp da',     N'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55', 40000, 180, 0, 1, 5, 1),
    (36, 6, N'Bánh Su Kem Vanilla Giòn Vỏ', N'Hộp 3 bánh su kem vỏ giòn phủ đường nhân custard vani ngập tràn', N'https://images.unsplash.com/photo-1509440159596-0249088772ff', 32000, 280, 0, 1, 5, 1);

    SET IDENTITY_INSERT dbo.MenuItems OFF;
    PRINT N'-> Đã nạp 36 MenuItems';
END
GO

-- ============================================================================
-- 9. TAGS (Các thẻ đặc trưng món ăn phục vụ gợi ý AI)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Tags)
BEGIN
    SET IDENTITY_INSERT dbo.Tags ON;
    INSERT INTO dbo.Tags (TagId, TagName) VALUES
    (1,  N'Giải nhiệt'),
    (2,  N'Ăn sáng'),
    (3,  N'Ít ngọt'),
    (4,  N'Ăn nhanh'),
    (5,  N'Món nước'),
    (6,  N'Bán chạy'),
    (7,  N'Thuần chay'),
    (8,  N'Cay nồng'),
    (9,  N'Healthy'),
    (10, N'Giòn tan'),
    (11, N'Đậm vị'),
    (12, N'Tráng miệng');
    SET IDENTITY_INSERT dbo.Tags OFF;
    PRINT N'-> Đã nạp 12 Tags';
END
GO

-- ============================================================================
-- 10. MENU ITEM TAGS (Liên kết món ăn với các thẻ)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.MenuItemTags)
BEGIN
    INSERT INTO dbo.MenuItemTags (ItemId, TagId) VALUES
    -- Cơm
    (1, 4), (1, 6), (1, 11),
    (2, 8), (2, 11),
    (3, 8), (3, 10),
    (4, 6), (4, 11),
    (5, 7), (5, 8), (5, 9),
    (6, 7), (6, 9), (6, 11),
    -- Bún Phở Mì
    (7, 2), (7, 5), (7, 6),
    (8, 5), (8, 8), (8, 11),
    (9, 5), (9, 8),
    (10, 4), (10, 11),
    (11, 2), (11, 5),
    (12, 5), (12, 7), (12, 9),
    -- Ăn vặt
    (13, 4), (13, 10),
    (14, 8), (14, 10),
    (15, 10),
    (16, 7), (16, 10),
    (17, 4),
    (18, 4), (18, 10),
    -- Cà phê
    (19, 2), (19, 3), (19, 6),
    (20, 2), (20, 6),
    (21, 2), (21, 4),
    (22, 6), (22, 11),
    (23, 1), (23, 3), (23, 9),
    (24, 2), (24, 3), (24, 9),
    -- Trà & Trà sữa
    (25, 6),
    (26, 1), (26, 6),
    (27, 1), (27, 9),
    (28, 6),
    (29, 6), (29, 11),
    (30, 1), (30, 9),
    -- Tráng miệng
    (31, 12),
    (32, 12),
    (33, 1), (33, 12),
    (34, 1), (34, 12),
    (35, 1), (35, 9), (35, 12),
    (36, 12);
    PRINT N'-> Đã nạp MenuItemTags';
END
GO

-- ============================================================================
-- 11. BRANCH MENU ITEMS (Thực đơn chi nhánh với IsAvailable & PriceOverride)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.BranchMenuItems)
BEGIN
    -- Mặc định nạp cả 36 món cho cả 3 chi nhánh
    DECLARE @bId INT = 1;
    WHILE @bId <= 3
    BEGIN
        INSERT INTO dbo.BranchMenuItems (BranchId, ItemId, IsAvailable, PriceOverride)
        SELECT @bId, ItemId, 1, NULL FROM dbo.MenuItems;
        SET @bId = @bId + 1;
    END

    -- Tùy biến chi nhánh 1 (Quận 1): Phí mặt bằng cao hơn -> Phở đặc biệt và Cơm bò tăng 5,000đ
    UPDATE dbo.BranchMenuItems SET PriceOverride = 74000 WHERE BranchId = 1 AND ItemId = 7;
    UPDATE dbo.BranchMenuItems SET PriceOverride = 70000 WHERE BranchId = 1 AND ItemId = 2;

    -- Tùy biến chi nhánh 2 (Quận 3): Tạm hết món Mì cay hải sản (IsAvailable = 0)
    UPDATE dbo.BranchMenuItems SET IsAvailable = 0 WHERE BranchId = 2 AND ItemId = 9;

    -- Tùy biến chi nhánh 3 (Bình Thạnh): Khuyến mãi Cà phê muối giảm 3,000đ, tạm hết Bánh Basque
    UPDATE dbo.BranchMenuItems SET PriceOverride = 32000 WHERE BranchId = 3 AND ItemId = 22;
    UPDATE dbo.BranchMenuItems SET IsAvailable = 0 WHERE BranchId = 3 AND ItemId = 32;

    PRINT N'-> Đã nạp BranchMenuItems với biến thiên giá và tính sẵn có';
END
GO

-- ============================================================================
-- 12. INGREDIENTS (35 nguyên liệu chính)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Ingredients)
BEGIN
    SET IDENTITY_INSERT dbo.Ingredients ON;
    INSERT INTO dbo.Ingredients (IngredientId, IngredientName, Unit, IsActive) VALUES
    (1,  N'Gạo ST25',            N'kg',   1),
    (2,  N'Thịt bò phi lê',      N'kg',   1),
    (3,  N'Thịt heo ba chỉ',     N'kg',   1),
    (4,  N'Thịt đùi gà',         N'kg',   1),
    (5,  N'Ức gà tươi',          N'kg',   1),
    (6,  N'Tôm tươi bóc vỏ',     N'kg',   1),
    (7,  N'Mực ống tươi',        N'kg',   1),
    (8,  N'Trứng gà tươi',       N'quả',  1),
    (9,  N'Bánh phở tươi',       N'kg',   1),
    (10, N'Bún tươi',            N'kg',   1),
    (11, N'Mì sợi Hàn Quốc',     N'gói',  1),
    (12, N'Đậu hũ non',          N'miếng',1),
    (13, N'Nấm hương & nấm đùi gà', N'kg', 1),
    (14, N'Rau củ tươi các loại', N'kg',  1),
    (15, N'Hành tây & hành lá',  N'kg',   1),
    (16, N'Ớt hiểm & sa tế',     N'kg',   1),
    (17, N'Gia vị nền (mắm, muối, đường)', N'kg', 1),
    (18, N'Khoai tây cắt thanh', N'kg',   1),
    (19, N'Bột phô mai lắc',     N'kg',   1),
    (20, N'Phô mai que Mozzarella', N'kg', 1),
    (21, N'Xúc xích Đức xông khói', N'kg', 1),
    (22, N'Bánh mì baguette',    N'ổ',    1),
    (23, N'Hạt cà phê Robusta',  N'kg',   1),
    (24, N'Sữa đặc có đường',    N'lon',  1),
    (25, N'Sữa tươi thanh trùng', N'lít', 1),
    (26, N'Trà đen Phúc Long',   N'kg',   1),
    (27, N'Trà lài thơm',        N'kg',   1),
    (28, N'Trân châu đen',       N'kg',   1),
    (29, N'Đào ngâm đóng hộp',   N'hộp',  1),
    (30, N'Cam sành tươi',       N'kg',   1),
    (31, N'Kem phô mai Cheese',  N'kg',   1),
    (32, N'Bột làm bánh & bơ lạt', N'kg', 1),
    (33, N'Phô mai Creamcheese', N'kg',   1),
    (34, N'Tuyết yến & táo đỏ',  N'kg',   1),
    (35, N'Dầu ăn thực vật',     N'lít',  1);
    SET IDENTITY_INSERT dbo.Ingredients OFF;
    PRINT N'-> Đã nạp 35 Ingredients';
END
GO

-- ============================================================================
-- 13. MENU ITEM INGREDIENTS (Định lượng công thức cho tất cả 36 món)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.MenuItemIngredients)
BEGIN
    INSERT INTO dbo.MenuItemIngredients (ItemId, IngredientId, QuantityPerServing) VALUES
    -- Cơm Tấm (ItemId=1): Gạo(0.2kg), Thịt heo(0.18kg), Trứng(1 quả), Gia vị(0.03kg)
    (1, 1, 0.200), (1, 3, 0.180), (1, 8, 1.000), (1, 17, 0.030),
    -- Cơm Bò Sa Tế (ItemId=2): Gạo(0.2kg), Bò(0.15kg), Ớt sa tế(0.04kg), Rau củ(0.08kg)
    (2, 1, 0.200), (2, 2, 0.150), (2, 16, 0.040), (2, 14, 0.080),
    -- Cơm Gà Xối Mỡ (ItemId=3): Gạo(0.2kg), Đùi gà(0.25kg), Dầu ăn(0.05lít), Gia vị(0.02kg)
    (3, 1, 0.200), (3, 4, 0.250), (3, 35, 0.050), (3, 17, 0.020),
    -- Cơm Hải Sản (ItemId=4): Gạo(0.2kg), Tôm(0.08kg), Mực(0.08kg), Trứng(1 quả)
    (4, 1, 0.200), (4, 6, 0.080), (4, 7, 0.080), (4, 8, 1.000),
    -- Cơm Đậu Hũ Cà Nấm (ItemId=5): Gạo(0.2kg), Đậu hũ(2 miếng), Nấm(0.08kg), Ớt sa tế(0.02kg)
    (5, 1, 0.200), (5, 12, 2.000), (5, 13, 0.080), (5, 16, 0.020),
    -- Cơm Chay Nấm Kho (ItemId=6): Gạo(0.2kg), Nấm(0.15kg), Rau củ(0.10kg), Gia vị(0.03kg)
    (6, 1, 0.200), (6, 13, 0.150), (6, 14, 0.100), (6, 17, 0.030),

    -- Phở Bò Tái Nạm (ItemId=7): Bánh phở(0.22kg), Thịt bò(0.16kg), Hành(0.04kg), Gia vị(0.03kg)
    (7, 9, 0.220), (7, 2, 0.160), (7, 15, 0.040), (7, 17, 0.030),
    -- Bún Bò Huế (ItemId=8): Bún tươi(0.22kg), Thịt bò(0.14kg), Ớt sa tế(0.05kg), Hành(0.03kg)
    (8, 10, 0.220), (8, 2, 0.140), (8, 16, 0.050), (8, 15, 0.030),
    -- Mì Cay Hải Sản (ItemId=9): Mì Hàn Quốc(1 gói), Tôm(0.08kg), Mực(0.08kg), Ớt sa tế(0.06kg)
    (9, 11, 1.000), (9, 6, 0.080), (9, 7, 0.080), (9, 16, 0.060),
    -- Mì Xào Bò (ItemId=10): Mì Hàn Quốc(1 gói), Thịt bò(0.12kg), Rau củ(0.10kg), Dầu ăn(0.02lít)
    (10, 11, 1.000), (10, 2, 0.120), (10, 14, 0.100), (10, 35, 0.020),
    -- Hủ Tiếu Nam Vang (ItemId=11): Bánh phở/hủ tiếu(0.2kg), Tôm(0.06kg), Thịt heo(0.08kg), Hành(0.03kg)
    (11, 9, 0.200), (11, 6, 0.060), (11, 3, 0.080), (11, 15, 0.030),
    -- Bún Chay (ItemId=12): Bún tươi(0.22kg), Đậu hũ(2 miếng), Nấm(0.1kg), Rau củ(0.08kg)
    (12, 10, 0.220), (12, 12, 2.000), (12, 13, 0.100), (12, 14, 0.080),

    -- Khoai tây lắc (ItemId=13): Khoai tây(0.2kg), Bột phô mai(0.03kg), Dầu ăn(0.04lít)
    (13, 18, 0.200), (13, 19, 0.030), (13, 35, 0.040),
    -- Gà viên chiên giòn (ItemId=14): Ức gà(0.18kg), Ớt sa tế(0.03kg), Dầu ăn(0.05lít)
    (14, 5, 0.180), (14, 16, 0.030), (14, 35, 0.050),
    -- Chả giò hải sản (ItemId=15): Tôm(0.08kg), Mực(0.06kg), Dầu ăn(0.04lít)
    (15, 6, 0.080), (15, 7, 0.060), (15, 35, 0.040),
    -- Đậu hũ phô mai (ItemId=16): Đậu hũ(2 miếng), Phô mai que(0.08kg), Dầu ăn(0.03lít)
    (16, 12, 2.000), (16, 20, 0.080), (16, 35, 0.030),
    -- Xúc xích nướng phô mai (ItemId=17): Xúc xích(0.15kg), Phô mai que(0.05kg)
    (17, 21, 0.150), (17, 20, 0.050),
    -- Bánh mì bơ tỏi (ItemId=18): Bánh mì(1 ổ), Bột làm bánh & bơ(0.04kg), Hành tỏi(0.02kg)
    (18, 22, 1.000), (18, 32, 0.040), (18, 15, 0.020),

    -- Cà phê đen (ItemId=19): Hạt cà phê(0.025kg), Gia vị đường(0.015kg)
    (19, 23, 0.025), (19, 17, 0.015),
    -- Cà phê sữa (ItemId=20): Hạt cà phê(0.025kg), Sữa đặc(0.08lon)
    (20, 23, 0.025), (20, 24, 0.080),
    -- Bạc xỉu (ItemId=21): Hạt cà phê(0.015kg), Sữa đặc(0.12lon), Sữa tươi(0.06lít)
    (21, 23, 0.015), (21, 24, 0.120), (21, 25, 0.060),
    -- Cà phê muối (ItemId=22): Hạt cà phê(0.025kg), Sữa đặc(0.06lon), Kem cheese(0.03kg)
    (22, 23, 0.025), (22, 24, 0.060), (22, 31, 0.030),
    -- Cold brew cam sả (ItemId=23): Hạt cà phê(0.03kg), Cam sành(0.15kg)
    (23, 23, 0.030), (23, 30, 0.150),
    -- Americano (ItemId=24): Hạt cà phê(0.025kg)
    (24, 23, 0.025),

    -- Trà sữa trân châu (ItemId=25): Trà đen(0.02kg), Sữa đặc(0.06lon), Sữa tươi(0.08lít), Trân châu(0.05kg)
    (25, 26, 0.020), (25, 24, 0.060), (25, 25, 0.080), (25, 28, 0.050),
    -- Trà đào cam sả (ItemId=26): Trà lài(0.018kg), Đào ngâm(0.12hộp), Cam sành(0.1kg)
    (26, 27, 0.018), (26, 29, 0.120), (26, 30, 0.100),
    -- Trà vải hoa hồng (ItemId=27): Trà lài(0.018kg), Đào/Vải ngâm(0.1hộp), Gia vị đường(0.02kg)
    (27, 27, 0.018), (27, 29, 0.100), (27, 17, 0.020),
    -- Trà xanh macchiato (ItemId=28): Trà lài(0.02kg), Kem phô mai Cheese(0.05kg), Sữa tươi(0.04lít)
    (28, 27, 0.020), (28, 31, 0.050), (28, 25, 0.040),
    -- Trà sữa ô long nướng (ItemId=29): Trà đen(0.025kg), Sữa đặc(0.08lon), Sữa tươi(0.08lít)
    (29, 26, 0.025), (29, 24, 0.080), (29, 25, 0.080),
    -- Trà chanh mật ong hạt chia (ItemId=30): Trà lài(0.015kg), Gia vị đường(0.03kg)
    (30, 27, 0.015), (30, 17, 0.030),

    -- Tiramisu (ItemId=31): Bột làm bánh & bơ(0.06kg), Phô mai Creamcheese(0.08kg), Trứng(1 quả)
    (31, 32, 0.060), (31, 33, 0.080), (31, 8, 1.000),
    -- Basque Cheesecake (ItemId=32): Phô mai Creamcheese(0.12kg), Sữa tươi(0.05lít), Trứng(1 quả)
    (32, 33, 0.120), (32, 25, 0.050), (32, 8, 1.000),
    -- Panna Cotta dâu (ItemId=33): Sữa tươi(0.1lít), Bột bơ sữa(0.04kg), Gia vị đường(0.02kg)
    (33, 25, 0.100), (33, 32, 0.040), (33, 17, 0.020),
    -- Chè Khúc Bạch (ItemId=34): Sữa tươi(0.12lít), Phô mai Cheese(0.03kg), Đào/vải(0.08hộp)
    (34, 25, 0.120), (34, 31, 0.030), (34, 29, 0.080),
    -- Chè Dưỡng Nhan (ItemId=35): Tuyết yến táo đỏ(0.06kg), Gia vị đường(0.03kg)
    (35, 34, 0.060), (35, 17, 0.030),
    -- Bánh Su Kem (ItemId=36): Bột làm bánh & bơ(0.08kg), Sữa tươi(0.08lít), Trứng(1 quả)
    (36, 32, 0.080), (36, 25, 0.080), (36, 8, 1.000);

    PRINT N'-> Đã nạp đầy đủ công thức MenuItemIngredients cho 36 món';
END
GO

-- ============================================================================
-- 14. BRANCH INVENTORY (Tồn kho cả 3 chi nhánh - có mặt hàng dưới ngưỡng MinThreshold)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.BranchInventory)
BEGIN
    DECLARE @branch INT = 1;
    WHILE @branch <= 3
    BEGIN
        INSERT INTO dbo.BranchInventory (BranchId, IngredientId, QuantityOnHand, MinThreshold)
        SELECT 
            @branch,
            IngredientId,
            CASE 
                -- Cố tình để 2 nguyên liệu dưới ngưỡng tại mỗi chi nhánh để demo View vw_BranchLowStock
                WHEN @branch = 1 AND IngredientId IN (2, 6) THEN 3.500  -- Bò phi lê và Tôm tươi tại CN1 thấp
                WHEN @branch = 2 AND IngredientId IN (7, 23) THEN 1.800 -- Mực tươi và Cà phê tại CN2 thấp
                WHEN @branch = 3 AND IngredientId IN (26, 33) THEN 2.200 -- Trà đen và Creamcheese tại CN3 thấp
                ELSE 50.000
            END AS QuantityOnHand,
            CASE 
                WHEN IngredientId IN (2, 6, 7, 23, 26, 33) THEN 10.000
                ELSE 15.000
            END AS MinThreshold
        FROM dbo.Ingredients;

        SET @branch = @branch + 1;
    END

    PRINT N'-> Đã nạp BranchInventory cho 3 chi nhánh (gồm các mặt hàng Low-Stock cảnh báo)';
END
GO

-- ============================================================================
-- 15. INVENTORY TRANSACTIONS (Giao dịch nhập kho mẫu ban đầu)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.InventoryTransactions)
BEGIN
    INSERT INTO dbo.InventoryTransactions (BranchId, IngredientId, TransactionType, Quantity, Note, OrderId, CreatedBy, CreatedAt)
    VALUES
    (1, 1,  N'IN', 100.000, N'Nhập kho đầu kỳ gạo ST25', NULL, 2, DATEADD(day, -58, SYSDATETIME())),
    (1, 2,  N'IN',  50.000, N'Nhập kho đầu kỳ thịt bò',   NULL, 2, DATEADD(day, -58, SYSDATETIME())),
    (1, 23, N'IN',  30.000, N'Nhập cà phê Robusta hạt',  NULL, 2, DATEADD(day, -58, SYSDATETIME())),
    (2, 1,  N'IN', 100.000, N'Nhập kho đầu kỳ gạo ST25', NULL, 3, DATEADD(day, -58, SYSDATETIME())),
    (2, 6,  N'IN',  40.000, N'Nhập tôm tươi cấp đông',    NULL, 3, DATEADD(day, -58, SYSDATETIME())),
    (3, 1,  N'IN', 100.000, N'Nhập kho đầu kỳ gạo ST25', NULL, 4, DATEADD(day, -58, SYSDATETIME())),
    (3, 26, N'IN',  25.000, N'Nhập trà đen Phúc Long',   NULL, 4, DATEADD(day, -58, SYSDATETIME())),
    (1, 2,  N'ADJUST', -2.000, N'Hao hụt sơ chế thịt bò', NULL, 2, DATEADD(day, -10, SYSDATETIME()));
    PRINT N'-> Đã nạp InventoryTransactions mẫu';
END
GO

-- ============================================================================
-- 16. CARTS & CART ITEMS (Giỏ hàng mẫu cho một số khách)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Carts)
BEGIN
    SET IDENTITY_INSERT dbo.Carts ON;
    INSERT INTO dbo.Carts (CartId, UserId, BranchId, UpdatedAt) VALUES
    (1, 15, 1, DATEADD(minute, -30, SYSDATETIME())),
    (2, 17, 1, DATEADD(minute, -15, SYSDATETIME())),
    (3, 18, 2, DATEADD(minute, -5,  SYSDATETIME()));
    SET IDENTITY_INSERT dbo.Carts OFF;

    INSERT INTO dbo.CartItems (CartId, ItemId, Quantity, Note) VALUES
    (1, 5, 2, N'Không bỏ hành và tiêu'),
    (1, 12, 1, N'Nước lèo để riêng'),
    (2, 22, 1, N'Ít đá nhiều kem muối'),
    (3, 25, 2, N'50% đường 70% đá, nhiều trân châu');
    PRINT N'-> Đã nạp Carts và CartItems';
END
GO

-- ============================================================================
-- 17. ORDERS, ORDERITEMS, ORDERSTATUSHISTORY, DELIVERIES, PAYMENTS, CALLBACK LOGS
-- Sinh 84 đơn hàng xác định trải dài 60 ngày gần nhất
-- Phù hợp khẩu vị từng khách hàng và tỉ lệ: ~50% COD, ~30% VNPAY, ~20% MOMO
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Orders)
BEGIN
    PRINT N'Đang khởi tạo 84 đơn hàng mẫu cùng OrderItems, Payments, Deliveries...';

    -- Biến bảng tạm chứa kịch bản 84 đơn hàng
    -- CustId: 15..22, BranchId: 1..3
    DECLARE @OrderScenarios TABLE (
        Seq INT PRIMARY KEY,
        DaysAgo INT,
        CustId INT,
        BranchId INT,
        OrderType NVARCHAR(20),
        Status NVARCHAR(30),
        PayMethod NVARCHAR(20),
        PayStatus NVARCHAR(20),
        DeliveryFee DECIMAL(18,0),
        Discount DECIMAL(18,0),
        CancelReason NVARCHAR(255),
        RecipientName NVARCHAR(100),
        Phone NVARCHAR(20),
        Address NVARCHAR(255),
        ShipperId INT,
        Item1Id INT, Item1Qty INT, Item1Price DECIMAL(18,0), Item1Name NVARCHAR(150),
        Item2Id INT, Item2Qty INT, Item2Price DECIMAL(18,0), Item2Name NVARCHAR(150)
    );

    -- Nạp 84 kịch bản xác định
    -- Giai đoạn 1: 72 đơn quá khứ (ngày -58 đến ngày -2) - Tất cả đều COMPLETED
    DECLARE @i INT = 1;
    WHILE @i <= 72
    BEGIN
        DECLARE @dayAgo INT = 58 - (@i * 56 / 72); -- Trải đều từ ngày 58 đến ngày 2 trước
        DECLARE @custId INT = 15 + ((@i - 1) % 8); -- Luân phiên 8 khách
        DECLARE @bId INT = 1 + ((@i - 1) % 3);    -- Luân phiên 3 chi nhánh
        DECLARE @oType NVARCHAR(20) = CASE WHEN @i % 4 = 0 THEN N'PICKUP' ELSE N'DELIVERY' END;
        DECLARE @pMethod NVARCHAR(20) = CASE 
            WHEN @i % 10 IN (1, 2, 4, 7, 9) THEN N'COD'
            WHEN @i % 10 IN (3, 5, 8)       THEN N'VNPAY'
            ELSE N'MOMO'
        END;
        DECLARE @dFee DECIMAL(18,0) = CASE WHEN @oType = N'PICKUP' THEN 0 ELSE 15000 END;
        DECLARE @disc DECIMAL(18,0) = CASE WHEN @i % 5 = 0 THEN 10000 ELSE 0 END;
        DECLARE @shipId INT = 11 + ((@i - 1) % 4);

        -- Chọn món khớp khẩu vị từng khách
        DECLARE @m1 INT, @m1p DECIMAL(18,0), @m1n NVARCHAR(150);
        DECLARE @m2 INT, @m2p DECIMAL(18,0), @m2n NVARCHAR(150);

        IF @custId = 15 -- Thuần chay
        BEGIN
            SET @m1 = 5; SET @m1p = 42000; SET @m1n = N'Cơm Đậu Hũ Sốt Cà Nấm Cay';
            SET @m2 = 12; SET @m2p = 45000; SET @m2n = N'Bún Chay Nước Lèo Nấm Đậu';
        END
        ELSE IF @custId = 16 -- Thích cay
        BEGIN
            SET @m1 = 2; SET @m1p = 65000; SET @m1n = N'Cơm Bò Xào Sa Tế';
            SET @m2 = 9; SET @m2p = 72000; SET @m2n = N'Mì Cay Hải Sản Cấp Độ 2';
        END
        ELSE IF @custId = 17 -- Cà phê
        BEGIN
            SET @m1 = 20; SET @m1p = 29000; SET @m1n = N'Cà Phê Sữa Đá Sài Gòn';
            SET @m2 = 22; SET @m2p = 35000; SET @m2n = N'Cà Phê Muối Xứ Huế';
        END
        ELSE IF @custId = 18 -- Trà sữa & tráng miệng
        BEGIN
            SET @m1 = 25; SET @m1p = 42000; SET @m1n = N'Trà Sữa Trân Châu Hoàng Gia';
            SET @m2 = 31; SET @m2p = 45000; SET @m2n = N'Bánh Tiramisu Truyền Thống';
        END
        ELSE IF @custId = 19 -- Cơm văn phòng
        BEGIN
            SET @m1 = 1; SET @m1p = 55000; SET @m1n = N'Cơm Tấm Sườn Bì Chả';
            SET @m2 = 20; SET @m2p = 29000; SET @m2n = N'Cà Phê Sữa Đá Sài Gòn';
        END
        ELSE IF @custId = 20 -- Healthy
        BEGIN
            SET @m1 = 23; SET @m1p = 45000; SET @m1n = N'Cold Brew Cam Sả Tươi';
            SET @m2 = 35; SET @m2p = 40000; SET @m2n = N'Chè Dưỡng Nhan Tuyết Yến';
        END
        ELSE IF @custId = 21 -- Món nước
        BEGIN
            SET @m1 = 7; SET @m1p = 69000; SET @m1n = N'Phở Bò Tái Nạm Đặc Biệt';
            SET @m2 = 8; SET @m2p = 65000; SET @m2n = N'Bún Bò Huế Sa Tế Cay';
        END
        ELSE -- Ăn vặt
        BEGIN
            SET @m1 = 13; SET @m1p = 32000; SET @m1n = N'Khoai Tây Lắc Phô Mai';
            SET @m2 = 14; SET @m2p = 45000; SET @m2n = N'Gà Viên Chiên Giòn Cay';
        END

        INSERT INTO @OrderScenarios VALUES (
            @i, @dayAgo, @custId, @bId, @oType, N'COMPLETED', @pMethod, N'PAID',
            @dFee, @disc, NULL,
            CONCAT(N'Khách hàng ', @custId), CONCAT(N'090500000', @custId - 14),
            CASE WHEN @oType = N'PICKUP' THEN NULL ELSE CONCAT(N'Địa chỉ giao số ', @i, N', TP. Hồ Chí Minh') END,
            @shipId,
            @m1, 1, @m1p, @m1n,
            @m2, 1, @m2p, @m2n
        );
        SET @i = @i + 1;
    END

    -- Giai đoạn 2: 12 đơn đặc biệt trong 2 ngày gần nhất / hiện tại (Seq 73..84)
    -- Seq 73: CANCELLED do khách đổi ý
    INSERT INTO @OrderScenarios VALUES (73, 2, 15, 1, N'DELIVERY', N'CANCELLED', N'COD', N'UNPAID', 15000, 0, N'Khách hàng bận việc đột xuất xin hủy đơn', N'Nguyễn Thị Thuần Chay', N'0905000001', N'18/4 Nguyễn Thị Minh Khai, Q1', 11, 5, 1, 42000, N'Cơm Đậu Hũ Sốt Cà Nấm Cay', 6, 1, 45000, N'Cơm Chay Nấm Kho Tiêu');

    -- Seq 74: CANCELLED do HẾT HẠN thanh toán VNPAY (Demo EXPIRED thanh toán)
    INSERT INTO @OrderScenarios VALUES (74, 2, 16, 2, N'DELIVERY', N'CANCELLED', N'VNPAY', N'FAILED', 15000, 0, N'Hết hạn thời gian thanh toán trực tuyến qua cổng VNPay', N'Trần Hùng Thích Cay', N'0905000002', N'Tòa Landmark 2, Bình Thạnh', 12, 2, 1, 65000, N'Cơm Bò Xào Sa Tế', 9, 1, 72000, N'Mì Cay Hải Sản Cấp Độ 2');

    -- Seq 75: CANCELLED do HẾT HẠN thanh toán MOMO (Demo EXPIRED thanh toán)
    INSERT INTO @OrderScenarios VALUES (75, 1, 18, 3, N'DELIVERY', N'CANCELLED', N'MOMO', N'FAILED', 15000, 0, N'Hết hạn thời gian thanh toán trực tuyến qua cổng MoMo', N'Phạm Mai Trà Sữa', N'0905000004', N'88 Nam Kỳ Khởi Nghĩa, Q1', 13, 25, 2, 42000, N'Trà Sữa Trân Châu Hoàng Gia', 31, 1, 45000, N'Bánh Tiramisu Truyền Thống');

    -- Seq 76: Đơn thanh toán thử lại lần 2 (Lần 1 VNPAY FAILED, lần 2 MOMO SUCCESS) -> COMPLETED
    INSERT INTO @OrderScenarios VALUES (76, 1, 19, 1, N'DELIVERY', N'COMPLETED', N'MOMO', N'PAID', 15000, 0, NULL, N'Vũ Văn Văn Phòng', N'0905000005', N'254 Nguyễn Đình Chiểu, Q3', 11, 1, 1, 55000, N'Cơm Tấm Sườn Bì Chả', 20, 1, 29000, N'Cà Phê Sữa Đá Sài Gòn');

    -- Seq 77: Đơn thanh toán thử lại lần 2 (Lần 1 MOMO EXPIRED, lần 2 COD SUCCESS) -> COMPLETED
    INSERT INTO @OrderScenarios VALUES (77, 1, 20, 2, N'DELIVERY', N'COMPLETED', N'COD', N'PAID', 15000, 0, NULL, N'Đặng Thanh Healthy', N'0905000006', N'Saigon Pearl, Bình Thạnh', 12, 23, 1, 45000, N'Cold Brew Cam Sả Tươi', 35, 1, 40000, N'Chè Dưỡng Nhan Tuyết Yến');

    -- Seq 78: Đơn thanh toán thử lại lần 2 (Lần 1 VNPAY EXPIRED, lần 2 VNPAY SUCCESS) -> COMPLETED
    INSERT INTO @OrderScenarios VALUES (78, 1, 21, 3, N'DELIVERY', N'COMPLETED', N'VNPAY', N'PAID', 15000, 0, NULL, N'Bùi Tuấn Món Nước', N'0905000007', N'45 Cách Mạng Tháng 8, Q1', 13, 7, 1, 69000, N'Phở Bò Tái Nạm Đặc Biệt', 8, 1, 65000, N'Bún Bò Huế Sa Tế Cay');

    -- Seq 79: Đang AWAITING_PAYMENT (VNPAY - Đang chờ khách quét QR, hết hạn sau 10 phút nữa)
    INSERT INTO @OrderScenarios VALUES (79, 0, 17, 1, N'DELIVERY', N'AWAITING_PAYMENT', N'VNPAY', N'PENDING', 15000, 0, NULL, N'Lê Minh Cà Phê', N'0905000003', N'Bitexco, Q1', 11, 20, 2, 29000, N'Cà Phê Sữa Đá Sài Gòn', 22, 1, 35000, N'Cà Phê Muối Xứ Huế');

    -- Seq 80: Đang AWAITING_PAYMENT (MOMO - Đang chờ khách mở app MoMo, hết hạn sau 12 phút nữa)
    INSERT INTO @OrderScenarios VALUES (80, 0, 18, 2, N'PICKUP', N'AWAITING_PAYMENT', N'MOMO', N'PENDING', 0, 0, NULL, N'Phạm Mai Trà Sữa', N'0905000004', NULL, NULL, 25, 2, 42000, N'Trà Sữa Trân Châu Hoàng Gia', 36, 1, 32000, N'Bánh Su Kem Vanilla Giòn Vỏ');

    -- Seq 81: Đang PENDING (Đơn COD mới đặt, chờ nhà hàng xác nhận)
    INSERT INTO @OrderScenarios VALUES (81, 0, 22, 3, N'DELIVERY', N'PENDING', N'COD', N'UNPAID', 15000, 0, NULL, N'Hồ Ánh Ăn Vặt', N'0905000008', N'475A Điện Biên Phủ, Bình Thạnh', 14, 13, 1, 32000, N'Khoai Tây Lắc Phô Mai', 14, 1, 45000, N'Gà Viên Chiên Giòn Cay');

    -- Seq 82: Đang PREPARING (Đã thanh toán VNPAY, bếp đang nấu)
    INSERT INTO @OrderScenarios VALUES (82, 0, 16, 1, N'DELIVERY', N'PREPARING', N'VNPAY', N'PAID', 15000, 0, NULL, N'Trần Hùng Thích Cay', N'0905000002', N'Tòa Landmark 2, Bình Thạnh', 11, 2, 1, 65000, N'Cơm Bò Xào Sa Tế', 9, 1, 72000, N'Mì Cay Hải Sản Cấp Độ 2');

    -- Seq 83: Đang READY (Nhà hàng đã nấu xong, chờ shipper lấy hàng)
    INSERT INTO @OrderScenarios VALUES (83, 0, 19, 2, N'DELIVERY', N'READY', N'MOMO', N'PAID', 15000, 0, NULL, N'Vũ Văn Văn Phòng', N'0905000005', N'254 Nguyễn Đình Chiểu, Q3', 12, 1, 1, 55000, N'Cơm Tấm Sườn Bì Chả', 20, 1, 29000, N'Cà Phê Sữa Đá Sài Gòn');

    -- Seq 84: Đang DELIVERING (Shipper đang giao trên đường)
    INSERT INTO @OrderScenarios VALUES (84, 0, 21, 3, N'DELIVERY', N'DELIVERING', N'COD', N'UNPAID', 15000, 0, NULL, N'Bùi Tuấn Món Nước', N'0905000007', N'45 Cách Mạng Tháng 8, Q1', 13, 7, 1, 69000, N'Phở Bò Tái Nạm Đặc Biệt', 8, 1, 65000, N'Bún Bò Huế Sa Tế Cay');

    -- Duyệt qua 84 dòng kịch bản để INSERT vào Orders, OrderItems, Payments, Deliveries
    DECLARE @curSeq INT = 1;
    WHILE @curSeq <= 84
    BEGIN
        DECLARE @cDaysAgo INT, @cCust INT, @cBId INT, @cOType NVARCHAR(20), @cStatus NVARCHAR(30), @cPMeth NVARCHAR(20), @cPStat NVARCHAR(20);
        DECLARE @cDFee DECIMAL(18,0), @cDisc DECIMAL(18,0), @cCancel NVARCHAR(255), @cRecName NVARCHAR(100), @cPhone NVARCHAR(20), @cAddr NVARCHAR(255), @cShipId INT;
        DECLARE @i1Id INT, @i1Q INT, @i1P DECIMAL(18,0), @i1N NVARCHAR(150);
        DECLARE @i2Id INT, @i2Q INT, @i2P DECIMAL(18,0), @i2N NVARCHAR(150);

        SELECT 
            @cDaysAgo = DaysAgo, @cCust = CustId, @cBId = BranchId, @cOType = OrderType, @cStatus = Status,
            @cPMeth = PayMethod, @cPStat = PayStatus, @cDFee = DeliveryFee, @cDisc = Discount, @cCancel = CancelReason,
            @cRecName = RecipientName, @cPhone = Phone, @cAddr = Address, @cShipId = ShipperId,
            @i1Id = Item1Id, @i1Q = Item1Qty, @i1P = Item1Price, @i1N = Item1Name,
            @i2Id = Item2Id, @i2Q = Item2Qty, @i2P = Item2Price, @i2N = Item2Name
        FROM @OrderScenarios WHERE Seq = @curSeq;

        DECLARE @subtotal DECIMAL(18,0) = (@i1P * @i1Q) + (@i2P * @i2Q);
        DECLARE @totalAmount DECIMAL(18,0) = @subtotal + @cDFee - @cDisc;
        
        -- Tính thời gian tạo đơn
        DECLARE @createdAt DATETIME2(0);
        IF @curSeq <= 78
            SET @createdAt = DATEADD(minute, (@curSeq * 17) % 720, CAST(CAST(DATEADD(day, -@cDaysAgo, SYSDATETIME()) AS DATE) AS DATETIME2(0)));
        ELSE IF @curSeq IN (79, 80)
            SET @createdAt = DATEADD(minute, -5, SYSDATETIME()); -- Đang chờ thanh toán, tạo cách đây 5 phút
        ELSE
            SET @createdAt = DATEADD(minute, -(@curSeq - 78) * 15, SYSDATETIME());

        DECLARE @paidAt DATETIME2(0) = CASE WHEN @cPStat = N'PAID' THEN DATEADD(minute, 5, @createdAt) ELSE NULL END;
        DECLARE @completedAt DATETIME2(0) = CASE WHEN @cStatus = N'COMPLETED' THEN DATEADD(minute, 40, @createdAt) ELSE NULL END;
        DECLARE @orderCode NVARCHAR(30) = CONCAT(N'FB', FORMAT(@createdAt, 'yyyyMMdd'), N'-', RIGHT(CONCAT('0000', @curSeq), 4));

        -- 1. Insert Orders
        INSERT INTO dbo.Orders (
            OrderCode, CustomerId, BranchId, OrderType, Status, PaymentMethod, PaymentStatus,
            Subtotal, DeliveryFee, DiscountAmount, RecipientName, RecipientPhone, DeliveryAddress,
            DeliveryLatitude, DeliveryLongitude, Note, CancelReason, HandledBy, CreatedAt, UpdatedAt, PaidAt, CompletedAt
        ) VALUES (
            @orderCode, @cCust, @cBId, @cOType, @cStatus, @cPMeth, @cPStat,
            @subtotal, @cDFee, @cDisc, @cRecName, @cPhone, @cAddr,
            CASE WHEN @cAddr IS NOT NULL THEN 10.776000 ELSE NULL END,
            CASE WHEN @cAddr IS NOT NULL THEN 106.700000 ELSE NULL END,
            N'Đơn hàng đặt qua ứng dụng F&B', @cCancel, 5, @createdAt, ISNULL(@completedAt, @createdAt), @paidAt, @completedAt
        );

        DECLARE @newOrderId INT = SCOPE_IDENTITY();

        -- 2. Insert OrderItems
        INSERT INTO dbo.OrderItems (OrderId, ItemId, ItemName, UnitPrice, Quantity, Note) VALUES
        (@newOrderId, @i1Id, @i1N, @i1P, @i1Q, N'Món chuẩn vị'),
        (@newOrderId, @i2Id, @i2N, @i2P, @i2Q, N'Món chuẩn vị');

        -- 3. Insert OrderStatusHistory
        INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt) VALUES
        (@newOrderId, CASE WHEN @cPMeth IN (N'VNPAY', N'MOMO') THEN N'AWAITING_PAYMENT' ELSE N'PENDING' END, @cCust, N'Khách khởi tạo đơn hàng', @createdAt);

        IF @cStatus IN (N'CONFIRMED', N'PREPARING', N'READY', N'DELIVERING', N'COMPLETED')
        BEGIN
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt) VALUES
            (@newOrderId, N'CONFIRMED', 5, N'Thu ngân chi nhánh xác nhận đơn', DATEADD(minute, 5, @createdAt)),
            (@newOrderId, N'PREPARING', 5, N'Bếp bắt đầu chế biến', DATEADD(minute, 8, @createdAt));
        END

        IF @cStatus IN (N'READY', N'DELIVERING', N'COMPLETED')
        BEGIN
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt) VALUES
            (@newOrderId, N'READY', 5, N'Món đã sẵn sàng tại quầy', DATEADD(minute, 20, @createdAt));
        END

        IF @cStatus IN (N'DELIVERING', N'COMPLETED')
        BEGIN
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt) VALUES
            (@newOrderId, N'DELIVERING', @cShipId, N'Shipper lấy hàng và bắt đầu giao', DATEADD(minute, 25, @createdAt));
        END

        IF @cStatus = N'COMPLETED'
        BEGIN
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt) VALUES
            (@newOrderId, N'COMPLETED', @cShipId, N'Giao hàng và hoàn tất đơn thành công', @completedAt);
        END
        ELSE IF @cStatus = N'CANCELLED'
        BEGIN
            INSERT INTO dbo.OrderStatusHistory (OrderId, Status, ChangedBy, Note, ChangedAt) VALUES
            (@newOrderId, N'CANCELLED', 5, @cCancel, DATEADD(minute, 15, @createdAt));
        END

        -- 4. Insert Deliveries (nếu là đơn DELIVERY)
        IF @cOType = N'DELIVERY'
        BEGIN
            DECLARE @delivStatus NVARCHAR(30) = CASE 
                WHEN @cStatus = N'COMPLETED' THEN N'DELIVERED'
                WHEN @cStatus = N'DELIVERING' THEN N'DELIVERING'
                WHEN @cStatus = N'READY' THEN N'ASSIGNED'
                WHEN @cStatus = N'CANCELLED' THEN N'FAILED'
                ELSE N'ASSIGNED'
            END;

            INSERT INTO dbo.Deliveries (
                OrderId, ShipperId, AssignedBy, DeliveryStatus, AssignedAt, PickedUpAt, DeliveredAt,
                CurrentLatitude, CurrentLongitude, LocationUpdatedAt, FailureReason
            ) VALUES (
                @newOrderId, @cShipId, 5, @delivStatus,
                DATEADD(minute, 10, @createdAt),
                CASE WHEN @delivStatus IN (N'DELIVERING', N'DELIVERED') THEN DATEADD(minute, 25, @createdAt) ELSE NULL END,
                CASE WHEN @delivStatus = N'DELIVERED' THEN @completedAt ELSE NULL END,
                10.778000, 106.702000, ISNULL(@completedAt, @createdAt),
                CASE WHEN @delivStatus = N'FAILED' THEN @cCancel ELSE NULL END
            );
        END

        -- 5. Insert Payments
        -- Với đơn thường: 1 bản ghi Payments
        IF @curSeq NOT IN (76, 77, 78)
        BEGIN
            DECLARE @payStat NVARCHAR(30);
            DECLARE @respCode NVARCHAR(20) = NULL;
            DECLARE @respMsg NVARCHAR(500) = NULL;
            DECLARE @provTxn NVARCHAR(64) = NULL;
            DECLARE @bankCode NVARCHAR(30) = NULL;
            DECLARE @expAt DATETIME2(0) = NULL;
            DECLARE @pPaidAt DATETIME2(0) = NULL;
            DECLARE @txnRef NVARCHAR(64);

            IF @cPMeth = N'COD'
            BEGIN
                SET @txnRef = @orderCode;
                SET @payStat = CASE WHEN @cStatus = N'COMPLETED' THEN N'SUCCESS' ELSE N'PENDING' END;
                SET @pPaidAt = CASE WHEN @payStat = N'SUCCESS' THEN @completedAt ELSE NULL END;
                SET @bankCode = N'CASH';
                SET @respCode = N'00';
                SET @respMsg = N'Thu tiền mặt khi nhận hàng';
            END
            ELSE IF @cPMeth = N'VNPAY'
            BEGIN
                SET @txnRef = CONCAT(N'VNP', FORMAT(@createdAt, 'yyyyMMddHHmmss'), RIGHT(CONCAT('0000', @curSeq), 4));
                SET @bankCode = N'NCB';
                IF @cStatus = N'COMPLETED' OR @cPStat = N'PAID'
                BEGIN
                    SET @payStat = N'SUCCESS';
                    SET @respCode = N'00';
                    SET @respMsg = N'Giao dịch thành công qua VNPay Sandbox';
                    SET @provTxn = CONCAT(N'14', RIGHT(CONCAT('0000000', @curSeq), 8));
                    SET @pPaidAt = @paidAt;
                END
                ELSE IF @cStatus = N'AWAITING_PAYMENT'
                BEGIN
                    SET @payStat = N'PENDING';
                    SET @expAt = DATEADD(minute, 15, @createdAt); -- Hết hạn sau 15 phút (trong tương lai)
                    SET @respMsg = N'Chờ người dùng quét mã VNPAY-QR';
                END
                ELSE IF @cStatus = N'CANCELLED'
                BEGIN
                    SET @payStat = N'EXPIRED';
                    SET @respCode = N'11';
                    SET @respMsg = N'Đã hết hạn chờ thanh toán';
                END
            END
            ELSE -- MOMO
            BEGIN
                SET @txnRef = CONCAT(N'MM', FORMAT(@createdAt, 'yyyyMMddHHmmss'), RIGHT(CONCAT('0000', @curSeq), 4));
                SET @bankCode = N'MOMO';
                IF @cStatus = N'COMPLETED' OR @cPStat = N'PAID'
                BEGIN
                    SET @payStat = N'SUCCESS';
                    SET @respCode = N'0';
                    SET @respMsg = N'Giao dịch MoMo thành công';
                    SET @provTxn = CONCAT(N'28', RIGHT(CONCAT('0000000', @curSeq), 8));
                    SET @pPaidAt = @paidAt;
                END
                ELSE IF @cStatus = N'AWAITING_PAYMENT'
                BEGIN
                    SET @payStat = N'PENDING';
                    SET @expAt = DATEADD(minute, 15, @createdAt);
                    SET @respMsg = N'Chờ người dùng thanh toán trên ứng dụng MoMo';
                END
                ELSE IF @cStatus = N'CANCELLED'
                BEGIN
                    SET @payStat = N'EXPIRED';
                    SET @respCode = N'1005';
                    SET @respMsg = N'Giao dịch hết hạn thanh toán';
                END
            END

            INSERT INTO dbo.Payments (
                OrderId, Provider, Amount, Status, TxnRef, RequestId, ProviderTransactionNo,
                ResponseCode, ResponseMessage, BankCode, PaymentChannel, PaymentUrl, ExpiresAt, PaidAt, CreatedAt, UpdatedAt
            ) VALUES (
                @newOrderId, @cPMeth, @totalAmount, @payStat, @txnRef,
                CASE WHEN @cPMeth = N'MOMO' THEN CONCAT(N'REQ_', @txnRef) ELSE NULL END,
                @provTxn, @respCode, @respMsg, @bankCode,
                CASE WHEN @cPMeth = N'COD' THEN N'DIRECT' ELSE N'GATEWAY' END,
                CASE WHEN @cPMeth <> N'COD' THEN CONCAT(N'https://sandbox.payment.local/pay?ref=', @txnRef) ELSE NULL END,
                @expAt, @pPaidAt, @createdAt, ISNULL(@pPaidAt, @createdAt)
            );
        END
        ELSE
        BEGIN
            -- 3 Đơn đặc biệt có 2 lần thanh toán: Lần 1 Thất bại/Hết hạn, Lần 2 Thành công
            IF @curSeq = 76 -- Lần 1 VNPAY FAILED (Khách hủy), Lần 2 MOMO SUCCESS
            BEGIN
                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef, ResponseCode, ResponseMessage, BankCode, CreatedAt, UpdatedAt)
                VALUES (@newOrderId, N'VNPAY', @totalAmount, N'FAILED', CONCAT(N'VNP_TRY1_', @orderCode), N'24', N'Khách hàng hủy giao dịch trên cổng VNPay', N'NCB', @createdAt, DATEADD(minute, 2, @createdAt));

                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef, RequestId, ProviderTransactionNo, ResponseCode, ResponseMessage, BankCode, PaidAt, CreatedAt, UpdatedAt)
                VALUES (@newOrderId, N'MOMO', @totalAmount, N'SUCCESS', CONCAT(N'MM_TRY2_', @orderCode), CONCAT(N'REQ_', @orderCode), N'28990001', N'0', N'Giao dịch MoMo thành công', N'MOMO', @paidAt, DATEADD(minute, 3, @createdAt), @paidAt);
            END
            ELSE IF @curSeq = 77 -- Lần 1 MOMO EXPIRED, Lần 2 COD SUCCESS
            BEGIN
                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef, RequestId, ResponseCode, ResponseMessage, BankCode, CreatedAt, UpdatedAt)
                VALUES (@newOrderId, N'MOMO', @totalAmount, N'EXPIRED', CONCAT(N'MM_TRY1_', @orderCode), CONCAT(N'REQ_', @orderCode), N'1005', N'Giao dịch MoMo hết hạn', N'MOMO', @createdAt, DATEADD(minute, 15, @createdAt));

                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef, ResponseCode, ResponseMessage, BankCode, PaidAt, CreatedAt, UpdatedAt)
                VALUES (@newOrderId, N'COD', @totalAmount, N'SUCCESS', @orderCode, N'00', N'Thu tiền mặt khi giao hàng', N'CASH', @completedAt, DATEADD(minute, 16, @createdAt), @completedAt);
            END
            ELSE IF @curSeq = 78 -- Lần 1 VNPAY EXPIRED, Lần 2 VNPAY SUCCESS
            BEGIN
                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef, ResponseCode, ResponseMessage, BankCode, CreatedAt, UpdatedAt)
                VALUES (@newOrderId, N'VNPAY', @totalAmount, N'EXPIRED', CONCAT(N'VNP_TRY1_', @orderCode), N'11', N'Đã hết hạn chờ thanh toán', N'NCB', @createdAt, DATEADD(minute, 15, @createdAt));

                INSERT INTO dbo.Payments (OrderId, Provider, Amount, Status, TxnRef, ProviderTransactionNo, ResponseCode, ResponseMessage, BankCode, PaidAt, CreatedAt, UpdatedAt)
                VALUES (@newOrderId, N'VNPAY', @totalAmount, N'SUCCESS', CONCAT(N'VNP_TRY2_', @orderCode), N'14990002', N'00', N'Giao dịch VNPay thành công', N'NCB', @paidAt, DATEADD(minute, 16, @createdAt), @paidAt);
            END
        END

        SET @curSeq = @curSeq + 1;
    END

    PRINT N'-> Đã hoàn thành nạp 84 Orders, OrderItems, OrderStatusHistory, Deliveries và Payments';
END
GO

-- ============================================================================
-- 18. PAYMENT CALLBACK LOGS (10 dòng mẫu cả RETURN và IPN, có 1 dòng sai chữ ký)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.PaymentCallbackLogs)
BEGIN
    -- Lấy PaymentId của các giao dịch VNPay và MoMo đã tạo
    DECLARE @pIdVnpaySuccess INT = (SELECT TOP 1 PaymentId FROM dbo.Payments WHERE Provider = N'VNPAY' AND Status = N'SUCCESS');
    DECLARE @pIdMomoSuccess INT  = (SELECT TOP 1 PaymentId FROM dbo.Payments WHERE Provider = N'MOMO' AND Status = N'SUCCESS');
    DECLARE @pIdFailed INT       = (SELECT TOP 1 PaymentId FROM dbo.Payments WHERE Status = N'FAILED');

    INSERT INTO dbo.PaymentCallbackLogs (PaymentId, Provider, CallbackType, RawPayload, SignatureValid, ReceivedAt, ProcessedAt, ProcessResult)
    VALUES
    -- 1. VNPay Return URL hợp lệ
    (@pIdVnpaySuccess, N'VNPAY', N'RETURN', N'{"vnp_ResponseCode":"00","vnp_TransactionNo":"14000001","vnp_Amount":"12400000","vnp_SecureHash":"a1b2c3d4e5f6..."}', 1, DATEADD(minute, 3, SYSDATETIME()), DATEADD(minute, 3, SYSDATETIME()), N'SUCCESS - Cập nhật trạng thái thanh toán thành công'),
    -- 2. VNPay IPN Server-to-Server hợp lệ
    (@pIdVnpaySuccess, N'VNPAY', N'IPN',    N'{"vnp_ResponseCode":"00","vnp_TransactionNo":"14000001","vnp_Amount":"12400000","vnp_SecureHash":"a1b2c3d4e5f6..."}', 1, DATEADD(minute, 3, SYSDATETIME()), DATEADD(minute, 3, SYSDATETIME()), N'SUCCESS - Xác nhận IPN VNPay thành công'),
    -- 3. MoMo Return URL hợp lệ
    (@pIdMomoSuccess,  N'MOMO',  N'RETURN', N'{"resultCode":0,"message":"Successful.","transId":28000001,"amount":99000,"signature":"88f9e0..."}', 1, DATEADD(minute, 4, SYSDATETIME()), DATEADD(minute, 4, SYSDATETIME()), N'SUCCESS - Giao dịch MoMo hợp lệ'),
    -- 4. MoMo IPN Callback hợp lệ
    (@pIdMomoSuccess,  N'MOMO',  N'IPN',    N'{"resultCode":0,"message":"Successful.","transId":28000001,"amount":99000,"signature":"88f9e0..."}', 1, DATEADD(minute, 4, SYSDATETIME()), DATEADD(minute, 4, SYSDATETIME()), N'SUCCESS - Xác nhận IPN MoMo thành công'),
    -- 5. VNPay Callback thất bại (khách hủy)
    (@pIdFailed,       N'VNPAY', N'RETURN', N'{"vnp_ResponseCode":"24","vnp_SecureHash":"999fff...","message":"User cancel"}', 1, DATEADD(hour, -2, SYSDATETIME()), DATEADD(hour, -2, SYSDATETIME()), N'FAILED - Khách hàng hủy giao dịch'),
    -- 6. MoMo IPN Callback thất bại
    (@pIdFailed,       N'MOMO',  N'IPN',    N'{"resultCode":1006,"message":"User denied confirmation.","signature":"333aaa..."}', 1, DATEADD(hour, -2, SYSDATETIME()), DATEADD(hour, -2, SYSDATETIME()), N'FAILED - Người dùng từ chối thanh toán'),
    -- 7. VNPay IPN bổ sung
    (@pIdVnpaySuccess, N'VNPAY', N'IPN',    N'{"vnp_ResponseCode":"00","vnp_SecureHash":"777bbb..."}', 1, DATEADD(hour, -5, SYSDATETIME()), DATEADD(hour, -5, SYSDATETIME()), N'SUCCESS - Duplicate IPN skipped'),
    -- 8. MoMo IPN bổ sung
    (@pIdMomoSuccess,  N'MOMO',  N'IPN',    N'{"resultCode":0,"signature":"666ccc..."}', 1, DATEADD(hour, -6, SYSDATETIME()), DATEADD(hour, -6, SYSDATETIME()), N'SUCCESS - Duplicate IPN skipped'),
    -- 9. GIAO DỊCH GIẢ MẠO - Sai chữ ký SHA256 (Demo từ chối callback giả mạo)
    (NULL,             N'VNPAY', N'IPN',    N'{"vnp_ResponseCode":"00","vnp_Amount":"99999999","vnp_SecureHash":"FAKE_CHECKSUM_HASH"}', 0, DATEADD(hour, -1, SYSDATETIME()), DATEADD(hour, -1, SYSDATETIME()), N'REJECTED - Chữ ký không hợp lệ (Signature mismatch). Nghi vấn giả mạo!'),
    -- 10. Không tìm thấy mã giao dịch đối soát
    (NULL,             N'MOMO',  N'IPN',    N'{"orderId":"MM_UNKNOWN_9999","resultCode":0,"signature":"valid_sig"}', 1, DATEADD(hour, -1, SYSDATETIME()), DATEADD(hour, -1, SYSDATETIME()), N'NOT_FOUND - Không tìm thấy bản ghi thanh toán trong hệ thống');

    PRINT N'-> Đã nạp 10 PaymentCallbackLogs mẫu (gồm trường hợp từ chối sai chữ ký)';
END
GO

-- ============================================================================
-- 19. CHAT SESSIONS & CHAT MESSAGES (Hội thoại tư vấn món ăn của Trợ lý AI)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.ChatSessions)
BEGIN
    SET IDENTITY_INSERT dbo.ChatSessions ON;
    INSERT INTO dbo.ChatSessions (SessionId, UserId, StartedAt, EndedAt) VALUES
    (1, 15, DATEADD(hour, -3, SYSDATETIME()), DATEADD(hour, -3, DATEADD(minute, 12, SYSDATETIME()))),
    (2, 17, DATEADD(hour, -1, SYSDATETIME()), DATEADD(hour, -1, DATEADD(minute, 8,  SYSDATETIME())));
    SET IDENTITY_INSERT dbo.ChatSessions OFF;

    INSERT INTO dbo.ChatMessages (SessionId, SenderType, Content, CreatedAt) VALUES
    -- Phiên 1: Khách thuần chay (User 15)
    (1, N'USER',      N'Chào bạn, trưa nay mình muốn ăn món chay thanh đạm, không quá cay và ít dầu mỡ thì quán có món gì ngon?', DATEADD(hour, -3, SYSDATETIME())),
    (1, N'ASSISTANT', N'Dạ chào bạn! Hệ thống F&B có 2 món thuần chay rất được yêu thích: "Cơm Đậu Hũ Sốt Cà Nấm Cay" thanh ngọt và "Bún Chay Nước Lèo Nấm Đậu" thơm phức nước dùng rau củ ngọt tự nhiên. Bạn có muốn đặt phần bún chay nóng hổi cho bữa trưa không ạ?', DATEADD(hour, -3, DATEADD(minute, 1, SYSDATETIME()))),
    (1, N'USER',      N'Món bún chay có kèm rau sống và đậu hũ chiên giòn không?', DATEADD(hour, -3, DATEADD(minute, 3, SYSDATETIME()))),
    (1, N'ASSISTANT', N'Dạ có đầy đủ rau xà lách, giá đỗ, bắp cải non và 2 miếng đậu hũ non chiên vàng giòn rụm ạ. Món chỉ có 380 calo, rất tốt cho sức khỏe!', DATEADD(hour, -3, DATEADD(minute, 4, SYSDATETIME()))),

    -- Phiên 2: Khách cà phê (User 17)
    (2, N'USER',      N'Tư vấn cho mình một combo cà phê sáng kèm đồ ăn nhẹ dưới 60k tại chi nhánh Bến Nghé Quận 1 với.', DATEADD(hour, -1, SYSDATETIME())),
    (2, N'ASSISTANT', N'Chào bạn! Tại chi nhánh Quận 1, bạn có thể chọn combo: "Cà phê Muối Xứ Huế" thơm béo mặn mà (35.000đ) kết hợp cùng "Bánh Mì Bơ Tỏi Nướng Giòn" thơm nức (28.000đ). Tổng cộng 63.000đ, hoặc đổi sang "Cà Phê Sữa Đá Sài Gòn" (29.000đ) thì tổng chỉ 57.000đ, hoàn toàn dưới 60k ạ!', DATEADD(hour, -1, DATEADD(minute, 1, SYSDATETIME())));

    PRINT N'-> Đã nạp ChatSessions và ChatMessages';
END
GO

-- ============================================================================
-- 20. RECOMMENDATIONS (16 gợi ý món ăn mẫu từ lịch sử, chat và độ phổ biến)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM dbo.Recommendations)
BEGIN
    INSERT INTO dbo.Recommendations (UserId, ItemId, SessionId, Source, Score, Reason, WasClicked, WasOrdered, CreatedAt) VALUES
    -- Gợi ý cho Khách 15 (Ăn chay)
    (15, 5,  1,    N'CHAT',    0.9500, N'Gợi ý từ trợ lý AI trong phiên chat tư vấn món chay thanh đạm', 1, 1, DATEADD(hour, -3, SYSDATETIME())),
    (15, 12, 1,    N'CHAT',    0.9200, N'Bún chay nấm đậu thanh mát phù hợp khẩu vị ăn chay trường', 1, 1, DATEADD(hour, -3, SYSDATETIME())),
    (15, 6,  NULL, N'HISTORY', 0.8800, N'Bạn thường xuyên đặt các món nấm kho vào bữa trưa', 1, 0, DATEADD(day, -2, SYSDATETIME())),
    (15, 35, NULL, N'POPULAR', 0.8100, N'Món tráng miệng thanh mát chè dưỡng nhan được yêu thích', 0, 0, DATEADD(day, -1, SYSDATETIME())),

    -- Gợi ý cho Khách 16 (Thích cay)
    (16, 2,  NULL, N'HISTORY', 0.9400, N'Dựa trên sở thích ăn cay cấp độ 3 và lịch sử đặt món bò sa tế', 1, 1, DATEADD(day, -3, SYSDATETIME())),
    (16, 9,  NULL, N'HISTORY', 0.9100, N'Mì cay hải sản cấp độ 2 phù hợp gu ẩm thực đậm đà của bạn', 1, 1, DATEADD(day, -2, SYSDATETIME())),
    (16, 8,  NULL, N'POPULAR', 0.8600, N'Bún bò Huế sa tế cay nồng là món bán chạy hàng đầu', 1, 0, DATEADD(day, -1, SYSDATETIME())),

    -- Gợi ý cho Khách 17 (Cà phê)
    (17, 22, 2,    N'CHAT',    0.9600, N'Cà phê muối đặc sản được trợ lý AI đề xuất trong phiên chat sáng nay', 1, 1, DATEADD(hour, -1, SYSDATETIME())),
    (17, 20, NULL, N'HISTORY', 0.9300, N'Bạn có thói quen uống Cà phê sữa đá vào khung giờ 08:00 - 09:30', 1, 1, DATEADD(day, -2, SYSDATETIME())),
    (17, 23, NULL, N'POPULAR', 0.8500, N'Cold brew cam sả tươi mới lạ cho tín đồ cà phê sạch', 0, 0, DATEADD(day, -1, SYSDATETIME())),

    -- Gợi ý cho Khách 18 (Trà sữa & Bánh ngọt)
    (18, 25, NULL, N'HISTORY', 0.9500, N'Bạn yêu thích trà sữa trân châu hoàng gia đậm vị béo ngậy', 1, 1, DATEADD(day, -3, SYSDATETIME())),
    (18, 31, NULL, N'HISTORY', 0.8900, N'Bánh Tiramisu Ý kết hợp tuyệt vời cùng thức uống trà sữa', 1, 1, DATEADD(day, -2, SYSDATETIME())),
    (18, 32, NULL, N'POPULAR', 0.8700, N'Cheesecake nướng Basque đang là món tráng miệng thịnh hành', 1, 0, DATEADD(day, -1, SYSDATETIME())),

    -- Gợi ý cho Khách 19, 20, 21, 22
    (19, 1,  NULL, N'HISTORY', 0.9200, N'Cơm tấm sườn bì chả thơm ngon cho bữa trưa văn phòng', 1, 1, DATEADD(day, -2, SYSDATETIME())),
    (20, 23, NULL, N'HISTORY', 0.9000, N'Thức uống ít calo phù hợp chế độ dinh dưỡng Healthy', 1, 1, DATEADD(day, -2, SYSDATETIME())),
    (21, 7,  NULL, N'HISTORY', 0.9300, N'Phở bò tái nạm nóng hổi chuẩn gu các món nước của bạn', 1, 1, DATEADD(day, -2, SYSDATETIME()));

    PRINT N'-> Đã nạp 16 Recommendations mẫu';
END
GO

PRINT N'============================================================================';
PRINT N'Hoàn tất nạp toàn bộ dữ liệu mẫu (04_seed_data.sql) an toàn và nhất quán!';
PRINT N'============================================================================';
GO
