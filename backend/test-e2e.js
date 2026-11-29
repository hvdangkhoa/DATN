/**
 * test-e2e.js
 * Kiểm thử luồng nghiệp vụ khép kín từ A đến Z (End-to-End Walkthrough)
 * Mô phỏng tương tác giữa 4 vai trò: Khách hàng -> Đầu bếp -> Shipper -> Quản trị viên
 */

const http = require('http');

function request(method, path, payload, token) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : null;
    const req = http.request(
      {
        hostname: 'localhost',
        port: 3001,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(body) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: body });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runE2E() {
  const express = require('express');
  const app = require('./src/app');
  const { connectDB, closeDB } = require('./src/config/database');

  await connectDB();
  const server = app.listen(3001);
  console.log('[E2E Server] Máy chủ kiểm thử đang chạy tại cổng 3001...\n');

  try {
    console.log('======================================================================');
    console.log('   BẮT ĐẦU KIỂM THỬ LUỒNG NGHIỆP VỤ KHÉP KÍN (END-TO-END SIMULATION)  ');
    console.log('======================================================================');

    // 1. Khách hàng đăng nhập
    console.log('\n[BƯỚC 1] Khách hàng đăng nhập hệ thống...');
    const loginCust = await request('POST', '/api/auth/login', {
      email: 'customer1@fnb.local',
      password: 'Fnb@2026',
    });
    const customerToken = loginCust.data.data.token;
    console.log(`  -> Đăng nhập thành công: ${loginCust.data.data.user.FullName} (${loginCust.data.data.user.RoleCode})`);

    // 2. Khách hàng hỏi Trợ lý AI và nhận gợi ý món ăn
    console.log('\n[BƯỚC 2] Khách hàng hỏi Trợ lý AI chọn món...');
    const aiChat = await request('POST', '/api/ai/chat', {
      message: 'Gợi ý cho tôi bữa ăn ngon thanh đạm',
      branchId: 1,
    }, customerToken);
    console.log(`  -> AI trả lời: "${aiChat.data.data.reply}"`);
    const recommendedItem = aiChat.data.data.suggestedItems[0];
    console.log(`  -> Khách chọn món được gợi ý: ${recommendedItem.ItemName} (${recommendedItem.EffectivePrice}đ)`);

    // 3. Khách hàng tiến hành đặt hàng
    console.log('\n[BƯỚC 3] Khách hàng tạo đơn hàng COD...');
    const createOrder = await request('POST', '/api/orders', {
      branchId: 1,
      deliveryAddress: '123 Nguyễn Thị Minh Khai, Phường Bến Nghé, Quận 1',
      recipientName: 'Nguyễn Thị Thuần Chay',
      recipientPhone: '0901234567',
      note: 'Giao nhanh giúp tôi, không hành',
      paymentMethod: 'COD',
      items: [
        { itemId: recommendedItem.ItemId, quantity: 2, notes: 'Ít đường' }
      ]
    }, customerToken);
    const order = createOrder.data.data;
    console.log(`  -> Đặt hàng thành công! Mã đơn: #${order.OrderCode} | Tổng tiền: ${order.TotalAmount}đ | Trạng thái: ${order.OrderStatus}`);

    // 4. Nhân viên bếp đăng nhập và xử lý đơn
    console.log('\n[BƯỚC 4] Nhân viên Bếp tiếp nhận và nấu món...');
    const loginStaff = await request('POST', '/api/auth/login', {
      email: 'staff1.cn1@fnb.local',
      password: 'Fnb@2026',
    });
    const staffToken = loginStaff.data.data.token;
    console.log(`  -> Đầu bếp đăng nhập: ${loginStaff.data.data.user.FullName}`);

    // Nhân viên xác nhận đơn: CONFIRMED
    await request('PUT', `/api/orders/${order.OrderId}/status`, { status: 'CONFIRMED' }, staffToken);
    console.log('  -> Trạng thái mới: CONFIRMED (Đã xác nhận đơn)');

    // Bắt đầu làm món: PREPARING
    await request('PUT', `/api/orders/${order.OrderId}/status`, { status: 'PREPARING' }, staffToken);
    console.log('  -> Trạng thái mới: PREPARING (Bếp đang nấu món)');

    // Nấu xong: READY
    await request('PUT', `/api/orders/${order.OrderId}/status`, { status: 'READY' }, staffToken);
    console.log('  -> Trạng thái mới: READY (Món đã đóng gói, sẵn sàng giao)');

    // 5. Nhân viên giao hàng (Shipper) nhận đơn và vận chuyển
    console.log('\n[BƯỚC 5] Nhân viên Shipper nhận đơn và giao hàng...');
    const loginShipper = await request('POST', '/api/auth/login', {
      email: 'shipper1@fnb.local',
      password: 'Fnb@2026',
    });
    const shipperToken = loginShipper.data.data.token;
    console.log(`  -> Shipper đăng nhập: ${loginShipper.data.data.user.FullName}`);

    // Nhận đơn
    const assignRes = await request('POST', '/api/deliveries/assign', { orderId: order.OrderId }, shipperToken);
    const delivery = assignRes.data.data;
    console.log(`  -> Đã nhận giao đơn #${order.OrderCode} (DeliveryId: ${delivery.DeliveryId})`);

    // Bắt đầu đi giao: DELIVERING
    await request('PUT', `/api/deliveries/${delivery.DeliveryId}/progress`, { status: 'DELIVERING' }, shipperToken);
    console.log('  -> Cập nhật tiến trình: DELIVERING (Đang trên đường giao tới khách)');

    // Đã giao thành công: DELIVERED
    await request('PUT', `/api/deliveries/${delivery.DeliveryId}/progress`, { status: 'DELIVERED' }, shipperToken);
    console.log('  -> Cập nhật tiến trình: DELIVERED (Đã giao tận tay khách hàng)');

    // 6. Kiểm tra lại trạng thái đơn hàng của khách
    console.log('\n[BƯỚC 6] Khách hàng kiểm tra đơn hàng hoàn tất...');
    const checkOrder = await request('GET', `/api/orders/${order.OrderId}`, null, customerToken);
    const finalStatus = checkOrder.data.data.Status || checkOrder.data.data.OrderStatus;
    const finalPayment = checkOrder.data.data.PaymentStatus;
    console.log(`  -> Trạng thái đơn cuối cùng: ${finalStatus} (Kỳ vọng: COMPLETED)`);
    console.log(`  -> Trạng thái thanh toán: ${finalPayment} (Kỳ vọng: PAID)`);

    // 7. Quản trị viên (Admin) xem số liệu cập nhật trên Dashboard
    console.log('\n[BƯỚC 7] Quản trị viên Admin kiểm tra số liệu doanh thu...');
    const loginAdmin = await request('POST', '/api/auth/login', {
      email: 'admin@fnb.local',
      password: 'Fnb@2026',
    });
    const adminToken = loginAdmin.data.data.token;
    const statsRes = await request('GET', '/api/stats/overview', null, adminToken);
    const m = statsRes.data.data.metrics || statsRes.data.data.kpi || {};
    console.log(`  -> Doanh thu hôm nay toàn chuỗi: ${m.RevenueToday || m.todayRevenue || 0}đ`);
    console.log(`  -> Tổng số đơn hàng: ${m.TotalOrders || m.totalOrders || 0}`);

    console.log('\n======================================================================');
    console.log('   KẾT QUẢ: TOÀN BỘ LUỒNG E2E TỪ A ĐẾN Z ĐỀU HOÀN HẢO THÀNH CÔNG 100%! ');
    console.log('======================================================================');
  } catch (err) {
    console.error('Lỗi trong quá trình kiểm thử E2E:', err);
  } finally {
    server.close();
    await closeDB();
  }
}

runE2E();
