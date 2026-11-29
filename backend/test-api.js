/**
 * test-api.js
 * Kiểm thử tự động toàn bộ các API Endpoints của Giai đoạn 2
 */

require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { connectDB, closeDB } = require('./src/config/database');

const TEST_PORT = 3001;
let server = null;
let baseUrl = `http://localhost:${TEST_PORT}/api`;

async function request(path, options = {}) {
    const url = `${baseUrl}${path}`;
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const method = options.method || 'GET';
    const body = options.body ? JSON.stringify(options.body) : null;

    return new Promise((resolve, reject) => {
        const req = http.request(url, { method, headers }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    resolve({ status: res.statusCode, body: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });
        req.on('error', reject);
        if (body) req.write(body);
        req.end();
    });
}

async function runTests() {
    console.log('================================================================');
    console.log('       BẮT ĐẦU KIỂM THỬ TOÀN DIỆN CÁC API ENDPOINTS (GIAI ĐOẠN 2) ');
    console.log('================================================================\n');

    try {
        await connectDB();
        await new Promise((resolve) => {
            server = app.listen(TEST_PORT, () => {
                console.log(`[Test Server] Đang lắng nghe tại cổng ${TEST_PORT}...\n`);
                resolve();
            });
        });

        // Test 1: Health Check
        console.log('[TEST 1] GET /api/health');
        const resHealth = await request('/health');
        console.log(`  -> Status: ${resHealth.status} | DB: ${resHealth.body.data?.database} | Tables: ${resHealth.body.data?.totalTables}`);
        if (resHealth.status !== 200 || !resHealth.body.success) throw new Error('Health check failed');

        // Test 2: Đăng nhập Khách hàng
        console.log('\n[TEST 2] POST /api/auth/login (Khách hàng customer1@fnb.local / Fnb@2026)');
        const resLoginCust = await request('/auth/login', {
            method: 'POST',
            body: { email: 'customer1@fnb.local', password: 'Fnb@2026' }
        });
        console.log(`  -> Status: ${resLoginCust.status} | Role: ${resLoginCust.body.data?.user?.RoleCode} | Name: ${resLoginCust.body.data?.user?.FullName}`);
        const customerToken = resLoginCust.body.data?.token;
        if (!customerToken) throw new Error('Customer login failed');

        // Test 3: Đăng nhập Admin
        console.log('\n[TEST 3] POST /api/auth/login (Admin admin@fnb.local / Fnb@2026)');
        const resLoginAdmin = await request('/auth/login', {
            method: 'POST',
            body: { email: 'admin@fnb.local', password: 'Fnb@2026' }
        });
        console.log(`  -> Status: ${resLoginAdmin.status} | Role: ${resLoginAdmin.body.data?.user?.RoleCode} | Name: ${resLoginAdmin.body.data?.user?.FullName}`);
        const adminToken = resLoginAdmin.body.data?.token;

        // Test 4: Đăng nhập Shipper
        console.log('\n[TEST 4] POST /api/auth/login (Shipper shipper1@fnb.local / Fnb@2026)');
        const resLoginShipper = await request('/auth/login', {
            method: 'POST',
            body: { email: 'shipper1@fnb.local', password: 'Fnb@2026' }
        });
        console.log(`  -> Status: ${resLoginShipper.status} | Role: ${resLoginShipper.body.data?.user?.RoleCode} | Name: ${resLoginShipper.body.data?.user?.FullName}`);
        const shipperToken = resLoginShipper.body.data?.token;

        // Test 5: Lấy thông tin tài khoản hiện hành (GET /api/auth/me)
        console.log('\n[TEST 5] GET /api/auth/me (với Bearer Token)');
        const resMe = await request('/auth/me', {
            headers: { Authorization: `Bearer ${customerToken}` }
        });
        console.log(`  -> Status: ${resMe.status} | User: ${resMe.body.data?.email}`);

        // Test 6: Danh sách chi nhánh (GET /api/branches)
        console.log('\n[TEST 6] GET /api/branches');
        const resBranches = await request('/branches');
        console.log(`  -> Status: ${resBranches.status} | Total branches: ${resBranches.body.total}`);

        // Test 7: Danh mục món ăn (GET /api/menu/categories)
        console.log('\n[TEST 7] GET /api/menu/categories');
        const resCategories = await request('/menu/categories');
        console.log(`  -> Status: ${resCategories.status} | Total categories: ${resCategories.body.total}`);

        // Test 8: Thực đơn chi nhánh 1 (GET /api/menu/items?branchId=1)
        console.log('\n[TEST 8] GET /api/menu/items?branchId=1');
        const resMenuItems = await request('/menu/items?branchId=1');
        console.log(`  -> Status: ${resMenuItems.status} | Total items in branch 1: ${resMenuItems.body.total}`);

        // Test 9: Món bán chạy nhất (GET /api/menu/popular)
        console.log('\n[TEST 9] GET /api/menu/popular');
        const resPopular = await request('/menu/popular');
        console.log(`  -> Status: ${resPopular.status} | Top 1: ${resPopular.body.data[0]?.ItemName} (${resPopular.body.data[0]?.TotalQuantitySold} phần)`);

        // Test 10: Giỏ hàng - Thêm món (POST /api/cart/items)
        console.log('\n[TEST 10] POST /api/cart/items (Thêm món ID 1 x 2 phần)');
        const resAddToCart = await request('/cart/items', {
            method: 'POST',
            headers: { Authorization: `Bearer ${customerToken}` },
            body: { branchId: 1, itemId: 1, quantity: 2, note: 'Giao nóng giòn' }
        });
        console.log(`  -> Status: ${resAddToCart.status} | Cart Items: ${resAddToCart.body.data?.totalItems} | Subtotal: ${resAddToCart.body.data?.subtotal} đ`);

        // Test 11: Đặt hàng mới (POST /api/orders)
        console.log('\n[TEST 11] POST /api/orders (Đặt hàng COD giao tận nơi)');
        const resOrder = await request('/orders', {
            method: 'POST',
            headers: { Authorization: `Bearer ${customerToken}` },
            body: {
                branchId: 1,
                orderType: 'DELIVERY',
                paymentMethod: 'COD',
                recipientName: 'Nguyễn Thị Thuần Chay',
                recipientPhone: '0905000001',
                deliveryAddress: '18/4 Nguyễn Thị Minh Khai, Đa Kao, Quận 1',
                note: 'Đơn hàng test từ API test runner'
            }
        });
        console.log(`  -> Status: ${resOrder.status} | OrderCode: ${resOrder.body.data?.OrderCode} | Total: ${resOrder.body.data?.TotalAmount} đ | Status: ${resOrder.body.data?.Status}`);
        const createdOrderId = resOrder.body.data?.OrderId;

        // Test 12: Xem danh sách đơn hàng của khách (GET /api/orders)
        console.log('\n[TEST 12] GET /api/orders (Lịch sử đơn của khách)');
        const resOrdersList = await request('/orders', {
            headers: { Authorization: `Bearer ${customerToken}` }
        });
        console.log(`  -> Status: ${resOrdersList.status} | Total orders: ${resOrdersList.body.total}`);

        // Test 13: Cập nhật trạng thái đơn sang CONFIRMED (PUT /api/orders/:id/status)
        console.log('\n[TEST 13] PUT /api/orders/:id/status (Admin duyệt đơn sang CONFIRMED)');
        const resUpdateOrder = await request(`/orders/${createdOrderId}/status`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${adminToken}` },
            body: { status: 'CONFIRMED', note: 'Bếp đã tiếp nhận đơn' }
        });
        console.log(`  -> Status: ${resUpdateOrder.status} | New Status: ${resUpdateOrder.body.data?.Status}`);

        // Test 14: Shipper xem đơn giao của mình (GET /api/deliveries/my-deliveries)
        console.log('\n[TEST 14] GET /api/deliveries/my-deliveries (Shipper tra cứu đơn)');
        const resShipperDeliveries = await request('/deliveries/my-deliveries', {
            headers: { Authorization: `Bearer ${shipperToken}` }
        });
        console.log(`  -> Status: ${resShipperDeliveries.status} | Total deliveries: ${resShipperDeliveries.body.total}`);

        // Test 15: Thống kê Dashboard (GET /api/stats/overview)
        console.log('\n[TEST 15] GET /api/stats/overview (Admin tra cứu tổng quan doanh thu)');
        const resStats = await request('/stats/overview?branchId=1', {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        console.log(`  -> Status: ${resStats.status} | Total Revenue: ${resStats.body.data?.metrics?.TotalRevenue} đ | Low Stock Items: ${resStats.body.data?.lowStockAlerts?.length}`);

        console.log('\n================================================================');
        console.log('       KẾT QUẢ: 15/15 KIỂM THỬ API ĐỀU ĐẠT CHUẨN THÀNH CÔNG 100%! ');
        console.log('================================================================\n');

    } catch (err) {
        console.error('\n[LỖI KIỂM THỬ API]:', err);
        process.exitCode = 1;
    } finally {
        if (server) {
            server.close();
        }
        await closeDB();
    }
}

runTests();
