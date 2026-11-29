# HỆ THỐNG QUẢN LÝ CHUỖI CỬA HÀNG F&B KẾT HỢP ỨNG DỤNG GIAO HÀNG VÀ TRỢ LÝ AI GỢI Ý MÓN ĂN
> **Đồ Án Tốt Nghiệp Ngành Công Nghệ Thông Tin**  
> **Kiến trúc**: React.js (Frontend) + Node.js Express (Backend RESTful API) + Microsoft SQL Server (Database) + AI Assistant (Gemini LLM & Heuristic Rule-Based Engine).

---

## 🌟 1. GIỚI THIỆU TỔNG QUAN

Hệ thống mô phỏng chuỗi nhà hàng ẩm thực F&B với 3 chi nhánh tại TP.HCM (Quận 1, Tân Bình, TP. Thủ Đức), hỗ trợ 5 vai trò người dùng trong một nền tảng thống nhất:
1. **Khách hàng (Customer)**: Ứng dụng đặt món di động (Mobile-First), tìm kiếm món ăn, lọc thuần chay, tuỳ chỉnh độ cay, theo dõi timeline đơn hàng thời gian thực, trò chuyện cùng Trợ lý Đầu bếp AI.
2. **Nhân viên cửa hàng / Bếp (Staff)**: Màn hình KDS tiếp nhận đơn, xác nhận, nấu món và đóng gói giao shipper.
3. **Quản lý chi nhánh (Branch Manager)**: Bật/tắt trạng thái món ăn (Còn phục vụ / Tạm hết), điều chỉnh giá bán riêng của chi nhánh.
4. **Nhân viên giao hàng (Shipper)**: Giao diện di động nhận đơn giao, gọi điện cho khách, cập nhật hành trình (Đang giao ➔ Đã giao).
5. **Quản trị viên hệ thống (Admin)**: Dashboard KPI thời gian thực, phân tích doanh thu toàn chuỗi, top món bán chạy, cảnh báo tồn kho nguyên liệu thấp.

---

## 🛠️ 2. CÔNG NGHỆ SỬ DỤNG (TECH STACK)

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Lucide Icons, Axios, React Router DOM v7.
- **Backend**: Node.js v26, Express.js 4, `mssql` & `msnodesqlv8` (Connection Pool hỗ trợ kết nối TCP 1433 & Windows Shared Memory ODBC).
- **Database**: Microsoft SQL Server 2025 Express (`FnbChainDB`, Collation: `Vietnamese_CI_AS`), 26 bảng, 7 View phân tích, Dữ liệu mẫu chuẩn hóa.
- **AI Engine**: Google Gemini API (`gemini-1.5-flash`) kết hợp **Heuristic Rule-Based Fallback Engine** (tự động chạy offline khi mất mạng hoặc không có API key, 100% không bao giờ bị lỗi khi bảo vệ).
- **Thiết bị thử nghiệm**: Android Emulator (`Pixel_9_2`) truy cập qua Google Chrome máy ảo tại `http://10.0.2.2:5173`.

---

## 🚀 3. HƯỚNG DẪN KHỞI CHẠY HỆ THỐNG (1-CLICK)

### Yêu cầu tiên quyết:
- Windows 11, Node.js (>= 18), npm (>= 9).
- Microsoft SQL Server đã cài đặt và tạo database `FnbChainDB` (user `sa`, password `123`).

### Cách 1: Khởi động tự động bằng Script (Khuyên dùng)
Tại thư mục gốc dự án, mở PowerShell và chạy:
```powershell
.\start-all.ps1
```
Script sẽ tự động mở 2 cửa sổ chạy song song:
- **Backend API**: `http://localhost:3000` (Kiểm tra sức khỏe CSDL tại `http://localhost:3000/api/health`)
- **Frontend App**: `http://localhost:5173`

### Cách 2: Khởi động thủ công từng phần
- **Backend**:
  ```powershell
  cd backend
  npm install
  npm run dev
  ```
- **Frontend**:
  ```powershell
  cd frontend
  npm install
  npm run dev
  ```

---

## 📱 4. HƯỚNG DẪN TRUY CẬP TRÊN ANDROID EMULATOR

1. Mở PowerShell và khởi động máy ảo Android:
   ```powershell
   .\start-emulator.ps1
   ```
2. Trên màn hình máy ảo Pixel 9, mở ứng dụng **Chrome**.
3. Nhập địa chỉ:
   👉 **`http://10.0.2.2:5173`**  
   *(Giải thích: `10.0.2.2` là IP loopback mặc định của Android Emulator trỏ về `localhost` của máy tính host. Cùng lúc đó, proxy trong `vite.config.js` tự động chuyển tiếp các request `/api` về `http://localhost:3000`)*.

---

## 🔑 5. DANH SÁCH TÀI KHOẢN KIỂM THỬ (MẬT KHẨU: `Fnb@2026`)

Trang đăng nhập (`/login`) có sẵn **5 nút "Đăng nhập nhanh"**, người chấm hoặc giảng viên chỉ cần click 1 lần là có thể trải nghiệm ngay:

| Vai trò | Email đăng nhập | Mật khẩu | Phạm vi quyền hạn |
| :--- | :--- | :--- | :--- |
| 👑 **Quản trị viên** | `admin@fnb.local` | `Fnb@2026` | Xem Dashboard doanh thu, cảnh báo tồn kho, toàn chuỗi 3 chi nhánh. |
| 🏬 **Quản lý CN1** | `manager.cn1@fnb.local` | `Fnb@2026` | Quản lý thực đơn chi nhánh Quận 1, bật/tắt món còn/hết hàng. |
| 🍳 **Nhân viên Bếp** | `staff1.cn1@fnb.local` | `Fnb@2026` | Nhận đơn, xác nhận, chuyển trạng thái nấu món và đóng gói. |
| 🛵 **Tài xế Shipper** | `shipper1@fnb.local` | `Fnb@2026` | Nhận đơn giao, gọi cho khách, cập nhật trạng thái đang giao & đã giao. |
| 🛍️ **Khách hàng** | `customer1@fnb.local` | `Fnb@2026` | Đặt món, cài đặt ăn chay/độ cay, hỏi Trợ lý AI, theo dõi timeline. |

---

## 🎬 6. KỊCH BẢN THUYẾT TRÌNH BẢO VỆ ĐỒ ÁN (DEMO WALKTHROUGH)

Khi trình bày trước hội đồng chấm đồ án, sinh viên thực hiện theo 5 bước tuần tự sau:

1. **Bước 1 - Khách hàng & Trợ lý AI**:
   - Đăng nhập bằng tài khoản **Khách hàng** (`customer1@fnb.local`).
   - Vào mục **Cá nhân** ➔ xem cài đặt khẩu vị: *Ăn chay: Bật, Độ cay tối đa: 1*.
   - Mở Trang chủ ➔ Khối **"Gợi Ý Riêng Cho Bạn (AI Đề Xuất)"** tự động lọc ra các món chay phù hợp với buổi ăn hiện tại.
   - Bấm nút nổi **`🤖 Trợ lý AI chọn món`** ➔ Click nút *"🌱 Gợi ý món chay thanh đạm"* ➔ AI trả lời và hiển thị thẻ món ăn trực tiếp ➔ Click nút `➕` để thêm ngay vào giỏ hàng.
   - Vào Giỏ hàng ➔ Chọn hình thức giao hàng tận nơi, phương thức COD ➔ Bấm **Xác nhận Đặt hàng** ➔ Hệ thống tạo đơn an toàn bằng SQL Transaction và hiển thị Timeline trạng thái đơn.
2. **Bước 2 - Nhân viên Bếp tiếp nhận đơn**:
   - Đăng xuất và đăng nhập vai trò **Nhân viên bếp** (`staff1.cn1@fnb.local`).
   - Màn hình Bếp hiển thị đơn hàng mới ở tab *Chờ xác nhận*.
   - Bấm **`Xác nhận đơn`** ➔ Trạng thái chuyển sang `CONFIRMED`.
   - Bấm **`Bắt đầu nấu món`** ➔ Trạng thái chuyển sang `PREPARING`.
   - Bấm **`Món đã xong (Sẵn sàng giao)`** ➔ Trạng thái chuyển sang `READY`.
3. **Bước 3 - Shipper giao hàng**:
   - Đăng nhập vai trò **Tài xế Shipper** (`shipper1@fnb.local`).
   - Tab *Đơn sẵn sàng nhận* hiển thị đơn vừa nấu xong ➔ Bấm **`🛵 Nhận đơn ngay`**.
   - Chuyển sang Tab *Đơn của tôi* ➔ Thấy địa chỉ khách hàng, nút gọi điện thoại ➔ Bấm **`Bắt đầu đi giao hàng`** (`DELIVERING`).
   - Khi giao tới nơi, bấm **`Xác nhận đã giao tới khách`** (`DELIVERED`).
4. **Bước 4 - Khách hàng xác minh**:
   - Đăng nhập lại tài khoản **Khách hàng** ➔ Đơn hàng đã tự động chuyển sang `COMPLETED` và trạng thái thanh toán là `PAID`.
5. **Bước 5 - Quản trị viên theo dõi số liệu**:
   - Đăng nhập vai trò **Quản trị viên (Admin)** (`admin@fnb.local`).
   - Trang Dashboard hiển thị ngay Doanh thu hôm nay vừa được cộng thêm, số đơn hoàn tất tăng lên và bảng cảnh báo tồn kho nguyên liệu chi nhánh.

---

## 🧪 7. CÁC TẬP LỆNH KIỂM THỬ TỰ ĐỘNG

Dự án cung cấp sẵn các bộ test script tự động để kiểm tra toàn vẹn hệ thống:
- `node backend/test-api.js`: Kiểm thử 15 API Endpoints chính (Auth, Menu, Order, Deliveries, Stats).
- `node backend/test-ai.js`: Kiểm thử 3 kịch bản AI Recommendation và AI Chatbot.
- `node backend/test-e2e.js`: Mô phỏng luồng nghiệp vụ khép kín từ Khách đặt ➔ Bếp nấu ➔ Shipper giao ➔ Doanh thu Admin.
- `powershell verify-stage3.ps1`: Kiểm tra build Frontend và kết nối CSDL.
- `powershell verify-stage4.ps1`: Kiểm tra tích hợp tổng thể AI và Frontend.

---
*Đồ án tốt nghiệp được xây dựng chuẩn mực, tuân thủ nguyên tắc Clean Architecture, Parameterized Query chống SQL Injection, mật khẩu mã hoá Bcrypt và phân quyền JWT.*
