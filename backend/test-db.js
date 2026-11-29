/**
 * test-db.js
 * Kịch bản kiểm tra kết nối từ Node.js đến SQL Server FnbChainDB
 */

const { connectDB, closeDB, getPool } = require('./src/config/database');

async function testConnection() {
    console.log('========================================================');
    console.log('  Kiểm thử kết nối Node.js -> Microsoft SQL Server      ');
    console.log('========================================================');

    try {
        const pool = await connectDB();

        // 1. Kiểm tra thông tin server & database
        console.log('\n[1/3] Đang kiểm tra phiên bản SQL Server & Database...');
        const infoResult = await pool.request().query(`
            SELECT 
                DB_NAME() AS DatabaseName,
                SUSER_SNAME() AS LoginUser,
                USER_NAME() AS DatabaseUser,
                SYSDATETIME() AS CurrentTime,
                (SELECT COUNT(1) FROM sys.tables) AS TableCount
        `);
        console.table(infoResult.recordset);

        // 2. Truy vấn dữ liệu thực tế từ bảng Branches
        console.log('\n[2/3] Đang lấy danh sách các Chi nhánh chuỗi F&B...');
        const branchResult = await pool.request().query(`
            SELECT BranchId, BranchCode, BranchName, Address, Phone, IsActive
            FROM dbo.Branches
            ORDER BY BranchId;
        `);
        console.table(branchResult.recordset);

        // 3. Truy vấn top 5 món ăn từ View vw_MenuItemPopularity
        console.log('\n[3/3] Đang lấy Top 5 món bán chạy nhất từ View vw_MenuItemPopularity...');
        const popularResult = await pool.request().query(`
            SELECT TOP 5 ItemId, ItemName, CategoryName, BasePrice, TotalOrdersCount, TotalQuantitySold, TotalRevenue
            FROM dbo.vw_MenuItemPopularity
            ORDER BY TotalQuantitySold DESC;
        `);
        console.table(popularResult.recordset);

        console.log('\n========================================================');
        console.log('  KẾT QUẢ: KẾT NỐI VÀ TRUY VẤN CSDL THÀNH CÔNG 100%!   ');
        console.log('========================================================');
    } catch (err) {
        console.error('\n[LỖI] Kiểm thử kết nối thất bại:', err);
    } finally {
        await closeDB();
    }
}

testConnection();
