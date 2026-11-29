-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 02_create_tables.sql
-- Mục đích: Tạo toàn bộ 26 bảng theo đúng đặc tả kỹ thuật
-- Quy ước đặt tên ràng buộc:
--   - PK: PK_<TableName>
--   - FK: FK_<ChildTable>_<ParentTable>
--   - UQ: UQ_<TableName>_<ColumnName>
--   - CK: CK_<TableName>_<ConditionName>
--   - DF: DF_<TableName>_<ColumnName>
-- Tính chất: Idempotent (kiểm tra OBJECT_ID trước khi tạo)
-- ============================================================================

USE [FnbChainDB];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

PRINT N'============================================================================';
PRINT N'Đang bắt đầu tạo cấu trúc 26 bảng dữ liệu...';
PRINT N'============================================================================';
GO

-- ============================================================================
-- NHÓM A: NGƯỜI DÙNG & CHI NHÁNH
-- ============================================================================

-- 1. Bảng Roles
IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Roles (
        RoleId INT IDENTITY(1,1) NOT NULL,
        RoleCode NVARCHAR(30) NOT NULL,
        RoleName NVARCHAR(50) NOT NULL,
        CONSTRAINT PK_Roles PRIMARY KEY CLUSTERED (RoleId),
        CONSTRAINT UQ_Roles_RoleCode UNIQUE (RoleCode),
        CONSTRAINT CK_Roles_RoleCode CHECK (RoleCode IN (N'ADMIN', N'BRANCH_MANAGER', N'STAFF', N'SHIPPER', N'CUSTOMER'))
    );
    PRINT N'-> Đã tạo bảng dbo.Roles';
END
GO

-- 2. Bảng Users
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserId INT IDENTITY(1,1) NOT NULL,
        RoleId INT NOT NULL,
        Email NVARCHAR(100) NOT NULL,
        PasswordHash NVARCHAR(255) NOT NULL,
        FullName NVARCHAR(100) NOT NULL,
        Phone NVARCHAR(20) NULL,
        AvatarUrl NVARCHAR(500) NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT (1),
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSDATETIME()),
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Users_UpdatedAt DEFAULT (SYSDATETIME()),
        LastLoginAt DATETIME2(0) NULL,
        CONSTRAINT PK_Users PRIMARY KEY CLUSTERED (UserId),
        CONSTRAINT UQ_Users_Email UNIQUE (Email),
        CONSTRAINT FK_Users_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(RoleId)
    );
    PRINT N'-> Đã tạo bảng dbo.Users';
END
GO

-- 3. Bảng Branches
IF OBJECT_ID(N'dbo.Branches', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Branches (
        BranchId INT IDENTITY(1,1) NOT NULL,
        BranchCode NVARCHAR(20) NOT NULL,
        BranchName NVARCHAR(100) NOT NULL,
        Address NVARCHAR(255) NOT NULL,
        City NVARCHAR(50) NOT NULL CONSTRAINT DF_Branches_City DEFAULT (N'Hồ Chí Minh'),
        Phone NVARCHAR(20) NOT NULL,
        Latitude DECIMAL(9,6) NOT NULL,
        Longitude DECIMAL(9,6) NOT NULL,
        OpenTime TIME(0) NOT NULL,
        CloseTime TIME(0) NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_Branches_IsActive DEFAULT (1),
        ManagerUserId INT NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Branches_CreatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_Branches PRIMARY KEY CLUSTERED (BranchId),
        CONSTRAINT UQ_Branches_BranchCode UNIQUE (BranchCode),
        CONSTRAINT FK_Branches_Users FOREIGN KEY (ManagerUserId) REFERENCES dbo.Users(UserId)
    );
    PRINT N'-> Đã tạo bảng dbo.Branches';
END
GO

-- 4. Bảng Employees
IF OBJECT_ID(N'dbo.Employees', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Employees (
        EmployeeId INT IDENTITY(1,1) NOT NULL,
        UserId INT NOT NULL,
        BranchId INT NULL, -- NULL cho Admin
        Position NVARCHAR(50) NOT NULL,
        HireDate DATE NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_Employees_IsActive DEFAULT (1),
        CONSTRAINT PK_Employees PRIMARY KEY CLUSTERED (EmployeeId),
        CONSTRAINT UQ_Employees_UserId UNIQUE (UserId),
        CONSTRAINT FK_Employees_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
        CONSTRAINT FK_Employees_Branches FOREIGN KEY (BranchId) REFERENCES dbo.Branches(BranchId)
    );
    PRINT N'-> Đã tạo bảng dbo.Employees';
END
GO

-- 5. Bảng CustomerAddresses
IF OBJECT_ID(N'dbo.CustomerAddresses', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerAddresses (
        AddressId INT IDENTITY(1,1) NOT NULL,
        UserId INT NOT NULL,
        Label NVARCHAR(50) NOT NULL, -- Ví dụ: Nhà riêng, Công ty
        RecipientName NVARCHAR(100) NOT NULL,
        Phone NVARCHAR(20) NOT NULL,
        AddressLine NVARCHAR(255) NOT NULL,
        Latitude DECIMAL(9,6) NULL,
        Longitude DECIMAL(9,6) NULL,
        IsDefault BIT NOT NULL CONSTRAINT DF_CustomerAddresses_IsDefault DEFAULT (0),
        CONSTRAINT PK_CustomerAddresses PRIMARY KEY CLUSTERED (AddressId),
        CONSTRAINT FK_CustomerAddresses_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId)
    );
    PRINT N'-> Đã tạo bảng dbo.CustomerAddresses';
END
GO

-- 6. Bảng CustomerPreferences
IF OBJECT_ID(N'dbo.CustomerPreferences', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerPreferences (
        UserId INT NOT NULL,
        IsVegetarian BIT NOT NULL CONSTRAINT DF_CustomerPreferences_IsVegetarian DEFAULT (0),
        MaxSpicyLevel TINYINT NOT NULL CONSTRAINT DF_CustomerPreferences_MaxSpicyLevel DEFAULT (3),
        Notes NVARCHAR(500) NULL,
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_CustomerPreferences_UpdatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_CustomerPreferences PRIMARY KEY CLUSTERED (UserId),
        CONSTRAINT FK_CustomerPreferences_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
        CONSTRAINT CK_CustomerPreferences_MaxSpicyLevel CHECK (MaxSpicyLevel BETWEEN 0 AND 3)
    );
    PRINT N'-> Đã tạo bảng dbo.CustomerPreferences';
END
GO

-- ============================================================================
-- NHÓM B: THỰC ĐƠN
-- ============================================================================

-- 7. Bảng Categories
IF OBJECT_ID(N'dbo.Categories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Categories (
        CategoryId INT IDENTITY(1,1) NOT NULL,
        CategoryName NVARCHAR(100) NOT NULL,
        Description NVARCHAR(500) NULL,
        DisplayOrder INT NOT NULL CONSTRAINT DF_Categories_DisplayOrder DEFAULT (0),
        IsActive BIT NOT NULL CONSTRAINT DF_Categories_IsActive DEFAULT (1),
        CONSTRAINT PK_Categories PRIMARY KEY CLUSTERED (CategoryId),
        CONSTRAINT UQ_Categories_CategoryName UNIQUE (CategoryName)
    );
    PRINT N'-> Đã tạo bảng dbo.Categories';
END
GO

-- 8. Bảng MenuItems
IF OBJECT_ID(N'dbo.MenuItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MenuItems (
        ItemId INT IDENTITY(1,1) NOT NULL,
        CategoryId INT NOT NULL,
        ItemName NVARCHAR(150) NOT NULL,
        Description NVARCHAR(500) NULL,
        ImageUrl NVARCHAR(500) NULL,
        BasePrice DECIMAL(18,0) NOT NULL,
        Calories INT NULL,
        SpicyLevel TINYINT NOT NULL CONSTRAINT DF_MenuItems_SpicyLevel DEFAULT (0),
        IsVegetarian BIT NOT NULL CONSTRAINT DF_MenuItems_IsVegetarian DEFAULT (0),
        PrepTimeMinutes INT NOT NULL CONSTRAINT DF_MenuItems_PrepTimeMinutes DEFAULT (15),
        IsActive BIT NOT NULL CONSTRAINT DF_MenuItems_IsActive DEFAULT (1),
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_MenuItems_CreatedAt DEFAULT (SYSDATETIME()),
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_MenuItems_UpdatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_MenuItems PRIMARY KEY CLUSTERED (ItemId),
        CONSTRAINT FK_MenuItems_Categories FOREIGN KEY (CategoryId) REFERENCES dbo.Categories(CategoryId),
        CONSTRAINT CK_MenuItems_BasePrice CHECK (BasePrice >= 0),
        CONSTRAINT CK_MenuItems_Calories CHECK (Calories IS NULL OR Calories >= 0),
        CONSTRAINT CK_MenuItems_SpicyLevel CHECK (SpicyLevel BETWEEN 0 AND 3),
        CONSTRAINT CK_MenuItems_PrepTimeMinutes CHECK (PrepTimeMinutes >= 0)
    );
    PRINT N'-> Đã tạo bảng dbo.MenuItems';
END
GO

-- 9. Bảng Tags
IF OBJECT_ID(N'dbo.Tags', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tags (
        TagId INT IDENTITY(1,1) NOT NULL,
        TagName NVARCHAR(50) NOT NULL,
        CONSTRAINT PK_Tags PRIMARY KEY CLUSTERED (TagId),
        CONSTRAINT UQ_Tags_TagName UNIQUE (TagName)
    );
    PRINT N'-> Đã tạo bảng dbo.Tags';
END
GO

-- 10. Bảng MenuItemTags (CASCADE DELETE theo đặc tả)
IF OBJECT_ID(N'dbo.MenuItemTags', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MenuItemTags (
        ItemId INT NOT NULL,
        TagId INT NOT NULL,
        CONSTRAINT PK_MenuItemTags PRIMARY KEY CLUSTERED (ItemId, TagId),
        CONSTRAINT FK_MenuItemTags_MenuItems FOREIGN KEY (ItemId) REFERENCES dbo.MenuItems(ItemId) ON DELETE CASCADE,
        CONSTRAINT FK_MenuItemTags_Tags FOREIGN KEY (TagId) REFERENCES dbo.Tags(TagId) ON DELETE CASCADE
    );
    PRINT N'-> Đã tạo bảng dbo.MenuItemTags';
END
GO

-- 11. Bảng BranchMenuItems
IF OBJECT_ID(N'dbo.BranchMenuItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.BranchMenuItems (
        BranchId INT NOT NULL,
        ItemId INT NOT NULL,
        IsAvailable BIT NOT NULL CONSTRAINT DF_BranchMenuItems_IsAvailable DEFAULT (1),
        PriceOverride DECIMAL(18,0) NULL,
        CONSTRAINT PK_BranchMenuItems PRIMARY KEY CLUSTERED (BranchId, ItemId),
        CONSTRAINT FK_BranchMenuItems_Branches FOREIGN KEY (BranchId) REFERENCES dbo.Branches(BranchId),
        CONSTRAINT FK_BranchMenuItems_MenuItems FOREIGN KEY (ItemId) REFERENCES dbo.MenuItems(ItemId),
        CONSTRAINT CK_BranchMenuItems_PriceOverride CHECK (PriceOverride IS NULL OR PriceOverride >= 0)
    );
    PRINT N'-> Đã tạo bảng dbo.BranchMenuItems';
END
GO

-- ============================================================================
-- NHÓM C: NGUYÊN LIỆU & TỒN KHO
-- ============================================================================

-- 12. Bảng Ingredients
IF OBJECT_ID(N'dbo.Ingredients', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Ingredients (
        IngredientId INT IDENTITY(1,1) NOT NULL,
        IngredientName NVARCHAR(100) NOT NULL,
        Unit NVARCHAR(20) NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_Ingredients_IsActive DEFAULT (1),
        CONSTRAINT PK_Ingredients PRIMARY KEY CLUSTERED (IngredientId),
        CONSTRAINT UQ_Ingredients_IngredientName UNIQUE (IngredientName)
    );
    PRINT N'-> Đã tạo bảng dbo.Ingredients';
END
GO

-- 13. Bảng MenuItemIngredients
IF OBJECT_ID(N'dbo.MenuItemIngredients', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.MenuItemIngredients (
        ItemId INT NOT NULL,
        IngredientId INT NOT NULL,
        QuantityPerServing DECIMAL(12,3) NOT NULL,
        CONSTRAINT PK_MenuItemIngredients PRIMARY KEY CLUSTERED (ItemId, IngredientId),
        CONSTRAINT FK_MenuItemIngredients_MenuItems FOREIGN KEY (ItemId) REFERENCES dbo.MenuItems(ItemId),
        CONSTRAINT FK_MenuItemIngredients_Ingredients FOREIGN KEY (IngredientId) REFERENCES dbo.Ingredients(IngredientId),
        CONSTRAINT CK_MenuItemIngredients_QuantityPerServing CHECK (QuantityPerServing > 0)
    );
    PRINT N'-> Đã tạo bảng dbo.MenuItemIngredients';
END
GO

-- 14. Bảng BranchInventory
IF OBJECT_ID(N'dbo.BranchInventory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.BranchInventory (
        BranchId INT NOT NULL,
        IngredientId INT NOT NULL,
        QuantityOnHand DECIMAL(14,3) NOT NULL CONSTRAINT DF_BranchInventory_QuantityOnHand DEFAULT (0),
        MinThreshold DECIMAL(14,3) NOT NULL CONSTRAINT DF_BranchInventory_MinThreshold DEFAULT (0),
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_BranchInventory_UpdatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_BranchInventory PRIMARY KEY CLUSTERED (BranchId, IngredientId),
        CONSTRAINT FK_BranchInventory_Branches FOREIGN KEY (BranchId) REFERENCES dbo.Branches(BranchId),
        CONSTRAINT FK_BranchInventory_Ingredients FOREIGN KEY (IngredientId) REFERENCES dbo.Ingredients(IngredientId),
        CONSTRAINT CK_BranchInventory_QuantityOnHand CHECK (QuantityOnHand >= 0),
        CONSTRAINT CK_BranchInventory_MinThreshold CHECK (MinThreshold >= 0)
    );
    PRINT N'-> Đã tạo bảng dbo.BranchInventory';
END
GO

-- 15. Bảng InventoryTransactions (Khóa ngoại OrderId sẽ liên kết sau khi tạo bảng Orders)
IF OBJECT_ID(N'dbo.InventoryTransactions', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.InventoryTransactions (
        TransactionId INT IDENTITY(1,1) NOT NULL,
        BranchId INT NOT NULL,
        IngredientId INT NOT NULL,
        TransactionType NVARCHAR(20) NOT NULL,
        Quantity DECIMAL(14,3) NOT NULL,
        Note NVARCHAR(255) NULL,
        OrderId INT NULL,
        CreatedBy INT NOT NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_InventoryTransactions_CreatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_InventoryTransactions PRIMARY KEY CLUSTERED (TransactionId),
        CONSTRAINT FK_InventoryTransactions_Branches FOREIGN KEY (BranchId) REFERENCES dbo.Branches(BranchId),
        CONSTRAINT FK_InventoryTransactions_Ingredients FOREIGN KEY (IngredientId) REFERENCES dbo.Ingredients(IngredientId),
        CONSTRAINT FK_InventoryTransactions_Users FOREIGN KEY (CreatedBy) REFERENCES dbo.Users(UserId),
        CONSTRAINT CK_InventoryTransactions_TransactionType CHECK (TransactionType IN (N'IN', N'OUT', N'ADJUST', N'ORDER_USE')),
        CONSTRAINT CK_InventoryTransactions_Quantity CHECK (Quantity <> 0)
    );
    PRINT N'-> Đã tạo bảng dbo.InventoryTransactions';
END
GO

-- ============================================================================
-- NHÓM D: ĐẶT MÓN & GIAO HÀNG
-- ============================================================================

-- 16. Bảng Carts
IF OBJECT_ID(N'dbo.Carts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Carts (
        CartId INT IDENTITY(1,1) NOT NULL,
        UserId INT NOT NULL,
        BranchId INT NULL,
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Carts_UpdatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_Carts PRIMARY KEY CLUSTERED (CartId),
        CONSTRAINT UQ_Carts_UserId UNIQUE (UserId),
        CONSTRAINT FK_Carts_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
        CONSTRAINT FK_Carts_Branches FOREIGN KEY (BranchId) REFERENCES dbo.Branches(BranchId)
    );
    PRINT N'-> Đã tạo bảng dbo.Carts';
END
GO

-- 17. Bảng CartItems (CASCADE DELETE theo Carts theo đặc tả)
IF OBJECT_ID(N'dbo.CartItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CartItems (
        CartItemId INT IDENTITY(1,1) NOT NULL,
        CartId INT NOT NULL,
        ItemId INT NOT NULL,
        Quantity INT NOT NULL,
        Note NVARCHAR(255) NULL,
        CONSTRAINT PK_CartItems PRIMARY KEY CLUSTERED (CartItemId),
        CONSTRAINT UQ_CartItems_Cart_Item UNIQUE (CartId, ItemId),
        CONSTRAINT FK_CartItems_Carts FOREIGN KEY (CartId) REFERENCES dbo.Carts(CartId) ON DELETE CASCADE,
        CONSTRAINT FK_CartItems_MenuItems FOREIGN KEY (ItemId) REFERENCES dbo.MenuItems(ItemId),
        CONSTRAINT CK_CartItems_Quantity CHECK (Quantity > 0)
    );
    PRINT N'-> Đã tạo bảng dbo.CartItems';
END
GO

-- 18. Bảng Orders
IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders (
        OrderId INT IDENTITY(1,1) NOT NULL,
        OrderCode NVARCHAR(30) NOT NULL,
        CustomerId INT NOT NULL,
        BranchId INT NOT NULL,
        OrderType NVARCHAR(20) NOT NULL,
        Status NVARCHAR(30) NOT NULL,
        PaymentMethod NVARCHAR(20) NOT NULL,
        PaymentStatus NVARCHAR(20) NOT NULL,
        Subtotal DECIMAL(18,0) NOT NULL,
        DeliveryFee DECIMAL(18,0) NOT NULL CONSTRAINT DF_Orders_DeliveryFee DEFAULT (0),
        DiscountAmount DECIMAL(18,0) NOT NULL CONSTRAINT DF_Orders_DiscountAmount DEFAULT (0),
        TotalAmount AS (Subtotal + DeliveryFee - DiscountAmount) PERSISTED,
        RecipientName NVARCHAR(100) NOT NULL,
        RecipientPhone NVARCHAR(20) NOT NULL,
        DeliveryAddress NVARCHAR(255) NULL,
        DeliveryLatitude DECIMAL(9,6) NULL,
        DeliveryLongitude DECIMAL(9,6) NULL,
        Note NVARCHAR(500) NULL,
        CancelReason NVARCHAR(255) NULL,
        HandledBy INT NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Orders_CreatedAt DEFAULT (SYSDATETIME()),
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Orders_UpdatedAt DEFAULT (SYSDATETIME()),
        PaidAt DATETIME2(0) NULL,
        CompletedAt DATETIME2(0) NULL,
        CONSTRAINT PK_Orders PRIMARY KEY CLUSTERED (OrderId),
        CONSTRAINT UQ_Orders_OrderCode UNIQUE (OrderCode),
        CONSTRAINT FK_Orders_Customers FOREIGN KEY (CustomerId) REFERENCES dbo.Users(UserId),
        CONSTRAINT FK_Orders_Branches FOREIGN KEY (BranchId) REFERENCES dbo.Branches(BranchId),
        CONSTRAINT FK_Orders_Handlers FOREIGN KEY (HandledBy) REFERENCES dbo.Users(UserId),
        CONSTRAINT CK_Orders_OrderType CHECK (OrderType IN (N'DELIVERY', N'PICKUP')),
        CONSTRAINT CK_Orders_Status CHECK (Status IN (
            N'AWAITING_PAYMENT', N'PENDING', N'CONFIRMED', N'PREPARING',
            N'READY', N'DELIVERING', N'COMPLETED', N'CANCELLED'
        )),
        CONSTRAINT CK_Orders_PaymentMethod CHECK (PaymentMethod IN (N'COD', N'VNPAY', N'MOMO')),
        CONSTRAINT CK_Orders_PaymentStatus CHECK (PaymentStatus IN (N'UNPAID', N'PENDING', N'PAID', N'FAILED', N'REFUNDED')),
        CONSTRAINT CK_Orders_Subtotal CHECK (Subtotal >= 0),
        CONSTRAINT CK_Orders_DeliveryFee CHECK (DeliveryFee >= 0),
        CONSTRAINT CK_Orders_DiscountAmount CHECK (DiscountAmount >= 0),
        CONSTRAINT CK_Orders_DeliveryAddress CHECK (OrderType <> N'DELIVERY' OR DeliveryAddress IS NOT NULL)
    );
    PRINT N'-> Đã tạo bảng dbo.Orders';
END
GO

-- Ràng buộc khóa ngoại từ InventoryTransactions sang Orders
IF OBJECT_ID(N'dbo.InventoryTransactions', N'U') IS NOT NULL AND OBJECT_ID(N'dbo.FK_InventoryTransactions_Orders', N'F') IS NULL
BEGIN
    ALTER TABLE dbo.InventoryTransactions
    ADD CONSTRAINT FK_InventoryTransactions_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(OrderId);
    PRINT N'-> Đã gắn FK_InventoryTransactions_Orders';
END
GO

-- 19. Bảng OrderItems
IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderItems (
        OrderItemId INT IDENTITY(1,1) NOT NULL,
        OrderId INT NOT NULL,
        ItemId INT NOT NULL,
        ItemName NVARCHAR(150) NOT NULL, -- Snapshot tên món tại thời điểm đặt
        UnitPrice DECIMAL(18,0) NOT NULL,
        Quantity INT NOT NULL,
        LineTotal AS (UnitPrice * Quantity) PERSISTED,
        Note NVARCHAR(255) NULL,
        CONSTRAINT PK_OrderItems PRIMARY KEY CLUSTERED (OrderItemId),
        CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(OrderId),
        CONSTRAINT FK_OrderItems_MenuItems FOREIGN KEY (ItemId) REFERENCES dbo.MenuItems(ItemId),
        CONSTRAINT CK_OrderItems_UnitPrice CHECK (UnitPrice >= 0),
        CONSTRAINT CK_OrderItems_Quantity CHECK (Quantity > 0)
    );
    PRINT N'-> Đã tạo bảng dbo.OrderItems';
END
GO

-- 20. Bảng OrderStatusHistory
IF OBJECT_ID(N'dbo.OrderStatusHistory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderStatusHistory (
        HistoryId INT IDENTITY(1,1) NOT NULL,
        OrderId INT NOT NULL,
        Status NVARCHAR(30) NOT NULL,
        ChangedBy INT NULL,
        Note NVARCHAR(255) NULL,
        ChangedAt DATETIME2(0) NOT NULL CONSTRAINT DF_OrderStatusHistory_ChangedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_OrderStatusHistory PRIMARY KEY CLUSTERED (HistoryId),
        CONSTRAINT FK_OrderStatusHistory_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(OrderId),
        CONSTRAINT FK_OrderStatusHistory_Users FOREIGN KEY (ChangedBy) REFERENCES dbo.Users(UserId),
        CONSTRAINT CK_OrderStatusHistory_Status CHECK (Status IN (
            N'AWAITING_PAYMENT', N'PENDING', N'CONFIRMED', N'PREPARING',
            N'READY', N'DELIVERING', N'COMPLETED', N'CANCELLED'
        ))
    );
    PRINT N'-> Đã tạo bảng dbo.OrderStatusHistory';
END
GO

-- 21. Bảng Deliveries
IF OBJECT_ID(N'dbo.Deliveries', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Deliveries (
        DeliveryId INT IDENTITY(1,1) NOT NULL,
        OrderId INT NOT NULL,
        ShipperId INT NOT NULL,
        AssignedBy INT NOT NULL,
        DeliveryStatus NVARCHAR(30) NOT NULL,
        AssignedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Deliveries_AssignedAt DEFAULT (SYSDATETIME()),
        PickedUpAt DATETIME2(0) NULL,
        DeliveredAt DATETIME2(0) NULL,
        CurrentLatitude DECIMAL(9,6) NULL,
        CurrentLongitude DECIMAL(9,6) NULL,
        LocationUpdatedAt DATETIME2(0) NULL,
        FailureReason NVARCHAR(255) NULL,
        CONSTRAINT PK_Deliveries PRIMARY KEY CLUSTERED (DeliveryId),
        CONSTRAINT UQ_Deliveries_OrderId UNIQUE (OrderId),
        CONSTRAINT FK_Deliveries_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(OrderId),
        CONSTRAINT FK_Deliveries_Shippers FOREIGN KEY (ShipperId) REFERENCES dbo.Users(UserId),
        CONSTRAINT FK_Deliveries_Assigners FOREIGN KEY (AssignedBy) REFERENCES dbo.Users(UserId),
        CONSTRAINT CK_Deliveries_DeliveryStatus CHECK (DeliveryStatus IN (
            N'ASSIGNED', N'PICKED_UP', N'DELIVERING', N'DELIVERED', N'FAILED'
        ))
    );
    PRINT N'-> Đã tạo bảng dbo.Deliveries';
END
GO

-- ============================================================================
-- NHÓM E: THANH TOÁN
-- ============================================================================

-- 22. Bảng Payments
IF OBJECT_ID(N'dbo.Payments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Payments (
        PaymentId INT IDENTITY(1,1) NOT NULL,
        OrderId INT NOT NULL,
        Provider NVARCHAR(20) NOT NULL,
        Amount DECIMAL(18,0) NOT NULL,
        Status NVARCHAR(30) NOT NULL,
        TxnRef NVARCHAR(64) NOT NULL,
        RequestId NVARCHAR(64) NULL,
        ProviderTransactionNo NVARCHAR(64) NULL,
        ResponseCode NVARCHAR(20) NULL,
        ResponseMessage NVARCHAR(500) NULL,
        BankCode NVARCHAR(30) NULL,
        PaymentChannel NVARCHAR(50) NULL,
        PaymentUrl NVARCHAR(2000) NULL,
        ExpiresAt DATETIME2(0) NULL,
        PaidAt DATETIME2(0) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Payments_CreatedAt DEFAULT (SYSDATETIME()),
        UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Payments_UpdatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_Payments PRIMARY KEY CLUSTERED (PaymentId),
        CONSTRAINT UQ_Payments_TxnRef UNIQUE (TxnRef),
        CONSTRAINT FK_Payments_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(OrderId),
        CONSTRAINT CK_Payments_Provider CHECK (Provider IN (N'COD', N'VNPAY', N'MOMO')),
        CONSTRAINT CK_Payments_Amount CHECK (Amount > 0),
        CONSTRAINT CK_Payments_Status CHECK (Status IN (
            N'INITIATED', N'PENDING', N'SUCCESS', N'FAILED', N'CANCELLED', N'EXPIRED', N'REFUNDED'
        ))
    );
    PRINT N'-> Đã tạo bảng dbo.Payments';
END
GO

-- 23. Bảng PaymentCallbackLogs
IF OBJECT_ID(N'dbo.PaymentCallbackLogs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PaymentCallbackLogs (
        LogId INT IDENTITY(1,1) NOT NULL,
        PaymentId INT NULL,
        Provider NVARCHAR(20) NOT NULL,
        CallbackType NVARCHAR(20) NOT NULL,
        RawPayload NVARCHAR(MAX) NOT NULL,
        SignatureValid BIT NULL,
        ReceivedAt DATETIME2(0) NOT NULL CONSTRAINT DF_PaymentCallbackLogs_ReceivedAt DEFAULT (SYSDATETIME()),
        ProcessedAt DATETIME2(0) NULL,
        ProcessResult NVARCHAR(200) NULL,
        CONSTRAINT PK_PaymentCallbackLogs PRIMARY KEY CLUSTERED (LogId),
        CONSTRAINT FK_PaymentCallbackLogs_Payments FOREIGN KEY (PaymentId) REFERENCES dbo.Payments(PaymentId),
        CONSTRAINT CK_PaymentCallbackLogs_Provider CHECK (Provider IN (N'VNPAY', N'MOMO')),
        CONSTRAINT CK_PaymentCallbackLogs_CallbackType CHECK (CallbackType IN (N'RETURN', N'IPN'))
    );
    PRINT N'-> Đã tạo bảng dbo.PaymentCallbackLogs';
END
GO

-- ============================================================================
-- NHÓM F: TRỢ LÝ AI
-- ============================================================================

-- 24. Bảng ChatSessions
IF OBJECT_ID(N'dbo.ChatSessions', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ChatSessions (
        SessionId INT IDENTITY(1,1) NOT NULL,
        UserId INT NOT NULL,
        StartedAt DATETIME2(0) NOT NULL CONSTRAINT DF_ChatSessions_StartedAt DEFAULT (SYSDATETIME()),
        EndedAt DATETIME2(0) NULL,
        CONSTRAINT PK_ChatSessions PRIMARY KEY CLUSTERED (SessionId),
        CONSTRAINT FK_ChatSessions_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId)
    );
    PRINT N'-> Đã tạo bảng dbo.ChatSessions';
END
GO

-- 25. Bảng ChatMessages
IF OBJECT_ID(N'dbo.ChatMessages', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ChatMessages (
        MessageId INT IDENTITY(1,1) NOT NULL,
        SessionId INT NOT NULL,
        SenderType NVARCHAR(20) NOT NULL,
        Content NVARCHAR(MAX) NOT NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_ChatMessages_CreatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_ChatMessages PRIMARY KEY CLUSTERED (MessageId),
        CONSTRAINT FK_ChatMessages_ChatSessions FOREIGN KEY (SessionId) REFERENCES dbo.ChatSessions(SessionId),
        CONSTRAINT CK_ChatMessages_SenderType CHECK (SenderType IN (N'USER', N'ASSISTANT'))
    );
    PRINT N'-> Đã tạo bảng dbo.ChatMessages';
END
GO

-- 26. Bảng Recommendations
IF OBJECT_ID(N'dbo.Recommendations', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Recommendations (
        RecommendationId INT IDENTITY(1,1) NOT NULL,
        UserId INT NOT NULL,
        ItemId INT NOT NULL,
        SessionId INT NULL,
        Source NVARCHAR(20) NOT NULL,
        Score DECIMAL(5,4) NULL,
        Reason NVARCHAR(500) NULL,
        WasClicked BIT NOT NULL CONSTRAINT DF_Recommendations_WasClicked DEFAULT (0),
        WasOrdered BIT NOT NULL CONSTRAINT DF_Recommendations_WasOrdered DEFAULT (0),
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Recommendations_CreatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_Recommendations PRIMARY KEY CLUSTERED (RecommendationId),
        CONSTRAINT FK_Recommendations_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId),
        CONSTRAINT FK_Recommendations_MenuItems FOREIGN KEY (ItemId) REFERENCES dbo.MenuItems(ItemId),
        CONSTRAINT FK_Recommendations_ChatSessions FOREIGN KEY (SessionId) REFERENCES dbo.ChatSessions(SessionId),
        CONSTRAINT CK_Recommendations_Source CHECK (Source IN (N'HISTORY', N'CHAT', N'POPULAR')),
        CONSTRAINT CK_Recommendations_Score CHECK (Score IS NULL OR (Score >= 0 AND Score <= 1))
    );
    PRINT N'-> Đã tạo bảng dbo.Recommendations';
END
GO

PRINT N'Hoàn tất script 02_create_tables.sql. Đã tạo đầy đủ 26 bảng chuẩn xác.';
GO
