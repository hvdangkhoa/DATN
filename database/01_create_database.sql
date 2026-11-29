-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 01_create_database.sql
-- Mục đích: Khởi tạo database FnbChainDB với collation Vietnamese_CI_AS
-- Tính chất: Idempotent (chạy lại an toàn, không làm hỏng dữ liệu nếu đã có)
-- ============================================================================

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

PRINT N'============================================================================';
PRINT N'Đang kiểm tra và khởi tạo Database FnbChainDB...';
PRINT N'============================================================================';
GO

IF DB_ID(N'FnbChainDB') IS NULL
BEGIN
    PRINT N'Database FnbChainDB chưa tồn tại. Đang tạo mới...';
    CREATE DATABASE [FnbChainDB]
    COLLATE Vietnamese_CI_AS;
    PRINT N'-> Đã tạo database FnbChainDB thành công với collation Vietnamese_CI_AS.';
END
ELSE
BEGIN
    PRINT N'-> Database FnbChainDB đã tồn tại sẵn. Bỏ qua bước tạo mới.';
END
GO

-- Cấu hình tối ưu cho ứng dụng Web / RESTful API (giảm lock contention)
USE [master];
GO

IF DB_ID(N'FnbChainDB') IS NOT NULL
BEGIN
    -- Bật Read Committed Snapshot Isolation (RCSI) nếu chưa bật
    IF (SELECT is_read_committed_snapshot_on FROM sys.databases WHERE name = N'FnbChainDB') = 0
    BEGIN
        PRINT N'Đang kích hoạt READ_COMMITTED_SNAPSHOT cho FnbChainDB...';
        ALTER DATABASE [FnbChainDB] SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;
        PRINT N'-> Đã kích hoạt READ_COMMITTED_SNAPSHOT.';
    END

    -- Cấu hình Recovery Model SIMPLE cho môi trường Dev / Express
    ALTER DATABASE [FnbChainDB] SET RECOVERY SIMPLE;
END
GO

PRINT N'Hoàn tất script 01_create_database.sql.';
GO
