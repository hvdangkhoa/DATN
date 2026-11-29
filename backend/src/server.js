require('dotenv').config();
const app = require('./app');
const { connectDB, closeDB } = require('./config/database');

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        console.log('====================================================');
        console.log('  Khởi động máy chủ F&B Chain Backend API...');
        console.log('====================================================');

        // Kết nối CSDL trước khi mở cổng nhận request
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(`[Server] Backend API đang chạy tại http://localhost:${PORT}`);
            console.log(`[Server] Health check: http://localhost:${PORT}/api/health`);
            console.log(`[Server] Chi nhánh:   http://localhost:${PORT}/api/branches`);
            console.log(`[Server] Thực đơn:    http://localhost:${PORT}/api/menu/items?branchId=1`);
            console.log('====================================================');
        });

        // Xử lý dừng máy chủ an toàn (Graceful Shutdown)
        const shutdown = async () => {
            console.log('\n[Server] Đang tiến hành dừng hệ thống an toàn...');
            server.close(async () => {
                await closeDB();
                console.log('[Server] Đã tắt máy chủ thành công.');
                process.exit(0);
            });
        };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
    } catch (err) {
        console.error('[Server Lỗi Fatal] Không thể khởi động máy chủ:', err.message);
        process.exit(1);
    }
}

startServer();
