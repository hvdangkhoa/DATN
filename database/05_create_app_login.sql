-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 05_create_app_login.sql
-- Mục đích: Tạo SQL Login và Database User cho backend Node.js (fnb_app)
-- Mật khẩu được truyền an toàn qua biến sqlcmd $(AppPassword)
-- Phân quyền theo nguyên tắc đặc quyền tối thiểu (Least Privilege):
--   - db_datareader (đọc bảng và views)
--   - db_datawriter (thêm/sửa/xóa dữ liệu bảng)
--   - GRANT EXECUTE TO fnb_app
--   - TUYỆT ĐỐI KHÔNG CẤP db_owner
-- ============================================================================

USE [master];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

PRINT N'============================================================================';
PRINT N'Đang kiểm tra và cấu hình tài khoản ứng dụng [fnb_app]...';
PRINT N'============================================================================';
GO

-- 1. Tạo Server Login
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'fnb_app')
BEGIN
    PRINT N'Đang tạo SQL Server Login [fnb_app]...';
    CREATE LOGIN [fnb_app] 
    WITH PASSWORD = N'$(AppPassword)', 
         CHECK_EXPIRATION = OFF, 
         CHECK_POLICY = OFF,
         DEFAULT_DATABASE = [FnbChainDB];
    PRINT N'-> Đã tạo SQL Server Login [fnb_app] thành công.';
END
ELSE
BEGIN
    PRINT N'SQL Server Login [fnb_app] đã tồn tại. Đang đồng bộ mật khẩu...';
    ALTER LOGIN [fnb_app] WITH PASSWORD = N'$(AppPassword)', DEFAULT_DATABASE = [FnbChainDB];
    PRINT N'-> Đã đồng bộ mật khẩu Login [fnb_app].';
END
GO

-- 2. Tạo Database User trong FnbChainDB
USE [FnbChainDB];
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'fnb_app')
BEGIN
    PRINT N'Đang tạo Database User [fnb_app] trong FnbChainDB...';
    CREATE USER [fnb_app] FOR LOGIN [fnb_app];
    PRINT N'-> Đã tạo Database User [fnb_app].';
END
ELSE
BEGIN
    PRINT N'-> Database User [fnb_app] đã tồn tại trong FnbChainDB.';
END
GO

-- 3. Phân quyền chuẩn Least Privilege
PRINT N'Đang cấp quyền tối thiểu cho [fnb_app]...';

-- Đọc dữ liệu
ALTER ROLE [db_datareader] ADD MEMBER [fnb_app];

-- Ghi dữ liệu
ALTER ROLE [db_datawriter] ADD MEMBER [fnb_app];

-- Thực thi
GRANT EXECUTE TO [fnb_app];

-- Đảm bảo không tồn tại đặc quyền db_owner
IF IS_ROLEMEMBER(N'db_owner', N'fnb_app') = 1
BEGIN
    ALTER ROLE [db_owner] DROP MEMBER [fnb_app];
    PRINT N'-> Đã thu hồi quyền db_owner từ [fnb_app] (Least Privilege).';
END
GO

PRINT N'Hoàn tất script 05_create_app_login.sql an toàn và bảo mật.';
GO
