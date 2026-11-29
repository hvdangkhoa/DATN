-- ============================================================================
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
--                               CẢNH BÁO NGUY HIỂM
--       SCRIPT NÀY CHỈ DÀNH CHO MÔI TRƯỜNG PHÁT TRIỂN (DEVELOPMENT / TEST)
--           SẼ XÓA TOÀN BỘ CƠ SỞ DỮ LIỆU FnbChainDB VÀ TÀI KHOẢN fnb_app!
--           DỮ LIỆU SẼ BỊ MẤT VĨNH VIỄN VÀ KHÔNG THỂ PHỤC HỒI!
-- !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
-- ============================================================================

USE [master];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

PRINT N'============================================================================';
PRINT N'Đang bắt đầu tiến trình hủy bỏ môi trường Database FnbChainDB...';
PRINT N'============================================================================';
GO

-- 1. Đóng toàn bộ kết nối và Drop Database FnbChainDB
IF DB_ID(N'FnbChainDB') IS NOT NULL
BEGIN
    PRINT N'Đang ngắt toàn bộ kết nối đang hoạt động tới FnbChainDB...';
    ALTER DATABASE [FnbChainDB] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    
    PRINT N'Đang xóa Database FnbChainDB...';
    DROP DATABASE [FnbChainDB];
    PRINT N'-> Đã xóa thành công Database FnbChainDB.';
END
ELSE
BEGIN
    PRINT N'-> Database FnbChainDB không tồn tại. Bỏ qua.';
END
GO

-- 2. Xóa SQL Server Login fnb_app
IF EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'fnb_app')
BEGIN
    PRINT N'Đang xóa Login [fnb_app]...';
    DROP LOGIN [fnb_app];
    PRINT N'-> Đã xóa Login [fnb_app].';
END
ELSE
BEGIN
    PRINT N'-> Login [fnb_app] không tồn tại. Bỏ qua.';
END
GO

PRINT N'============================================================================';
PRINT N'Đã hoàn tất dọn dẹp sạch sẽ cơ sở dữ liệu FnbChainDB!';
PRINT N'============================================================================';
GO
