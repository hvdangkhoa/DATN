/**
 * health.controller.js
 * Endpoint kiểm tra tình trạng máy chủ và kết nối CSDL bằng câu lệnh SELECT 1
 */

const { getPool } = require('../config/database');

async function checkHealth(req, res, next) {
    try {
        const pool = getPool();
        // Chạy câu lệnh SELECT 1 theo đúng yêu cầu Giai đoạn 1
        const result = await pool.request().query(`
            SELECT 
                1 AS ok,
                DB_NAME() AS [currentDb],
                @@VERSION AS [version],
                SYSDATETIME() AS [serverTime],
                (SELECT COUNT(1) FROM sys.tables) AS [totalTables]
        `);

        const row = result.recordset[0];

        res.status(200).json({
            success: true,
            status: 'UP',
            message: 'Kết nối CSDL SQL Server thành công.',
            data: {
                select1: row.ok,
                database: row.currentDb,
                totalTables: row.totalTables,
                serverTime: row.serverTime,
                sqlVersion: row.version.split('\n')[0].trim(),
            },
            uptimeSeconds: Math.floor(process.uptime()),
        });
    } catch (err) {
        res.status(503).json({
            success: false,
            status: 'DOWN',
            message: 'Kết nối CSDL SQL Server thất bại.',
            error: err.message,
        });
    }
}

module.exports = {
    checkHealth,
};
