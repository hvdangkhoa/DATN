-- ============================================================================
-- ĐỒ ÁN TỐT NGHIỆP: QUẢN LÝ CHUỖI F&B KẾT HỢP GIAO HÀNG VÀ AI GỢI Ý MÓN ĂN
-- Script: 07_create_social_accounts.sql
-- Mục đích: Tạo bảng dbo.UserSocialAccounts để liên kết tài khoản OAuth (Google, Facebook, Zalo)
-- ============================================================================

USE [FnbChainDB];
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

IF OBJECT_ID(N'dbo.UserSocialAccounts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserSocialAccounts (
        SocialAccountId INT IDENTITY(1,1) NOT NULL,
        UserId INT NOT NULL,
        Provider NVARCHAR(30) NOT NULL, -- 'GOOGLE', 'FACEBOOK', 'ZALO'
        ProviderId NVARCHAR(100) NOT NULL, -- Google sub, Facebook id, Zalo id
        Email NVARCHAR(100) NULL,
        CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_UserSocialAccounts_CreatedAt DEFAULT (SYSDATETIME()),
        CONSTRAINT PK_UserSocialAccounts PRIMARY KEY CLUSTERED (SocialAccountId),
        CONSTRAINT FK_UserSocialAccounts_Users FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE,
        CONSTRAINT UQ_UserSocialAccounts_Provider_ProviderId UNIQUE (Provider, ProviderId),
        CONSTRAINT CK_UserSocialAccounts_Provider CHECK (Provider IN (N'GOOGLE', N'FACEBOOK', N'ZALO'))
    );
    CREATE NONCLUSTERED INDEX IX_UserSocialAccounts_UserId ON dbo.UserSocialAccounts (UserId);
    PRINT N'-> Đã tạo bảng dbo.UserSocialAccounts thành công.';
END
ELSE
BEGIN
    PRINT N'-> Bảng dbo.UserSocialAccounts đã tồn tại sẵn.';
END
GO
