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



## 🛠️ 2. CÔNG NGHỆ SỬ DỤNG (TECH STACK)

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Lucide Icons, Axios, React Router DOM v7.
- **Backend**: Node.js v26, Express.js 4, `mssql` & `msnodesqlv8` (Connection Pool hỗ trợ kết nối TCP 1433 & Windows Shared Memory ODBC).
- **Database**: Microsoft SQL Server 2025 Express (`FnbChainDB`, Collation: `Vietnamese_CI_AS`), 26 bảng, 7 View phân tích, Dữ liệu mẫu chuẩn hóa.
- **AI Engine**: Google Gemini API (`gemini-1.5-flash`) kết hợp **Heuristic Rule-Based Fallback Engine** (tự động chạy offline khi mất mạng hoặc không có API key, 100% không bao giờ bị lỗi khi bảo vệ).
- **Thiết bị thử nghiệm**: Android Emulator (`Pixel_9_2`) truy cập qua Google Chrome máy ảo tại `http://10.0.2.2:5173`.

---

##  3. HƯỚNG DẪN KHỞI CHẠY HỆ THỐNG (1-CLICK)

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

##  4. HƯỚNG DẪN TRUY CẬP TRÊN ANDROID EMULATOR

1. Mở PowerShell và khởi động máy ảo Android:
   ```powershell
   .\start-emulator.ps1
   ```
2. Trên màn hình máy ảo Pixel 9, mở ứng dụng **Chrome**.
3. Nhập địa chỉ:
    **`http://10.0.2.2:5173`**  
   *(Giải thích: `10.0.2.2` là IP loopback mặc định của Android Emulator trỏ về `localhost` của máy tính host. Cùng lúc đó, proxy trong `vite.config.js` tự động chuyển tiếp các request `/api` về `http://localhost:3000`)*.

---

##  5. DANH SÁCH TÀI KHOẢN KIỂM THỬ (MẬT KHẨU: `Fnb@2026`)

Trang đăng nhập (`/login`) có sẵn **5 nút "Đăng nhập nhanh"**, người chấm hoặc giảng viên chỉ cần click 1 lần là có thể trải nghiệm ngay:

| Vai trò | Email đăng nhập | Mật khẩu | Phạm vi quyền hạn |
| :--- | :--- | :--- | :--- |
|  **Quản trị viên** | `admin@fnb.local` | `Fnb@2026` | Xem Dashboard doanh thu, cảnh báo tồn kho, toàn chuỗi 3 chi nhánh. |
|  **Quản lý CN1** | `manager.cn1@fnb.local` | `Fnb@2026` | Quản lý thực đơn chi nhánh Quận 1, bật/tắt món còn/hết hàng. |
|  **Nhân viên Bếp** | `staff1.cn1@fnb.local` | `Fnb@2026` | Nhận đơn, xác nhận, chuyển trạng thái nấu món và đóng gói. |
|  **Tài xế Shipper** | `shipper1@fnb.local` | `Fnb@2026` | Nhận đơn giao, gọi cho khách, cập nhật trạng thái đang giao & đã giao. |
| 🛍️ **Khách hàng** | `customer1@fnb.local` | `Fnb@2026` | Đặt món, cài đặt ăn chay/độ cay, hỏi Trợ lý AI, theo dõi timeline. |

### 🌐 Đăng nhập nhanh bằng Mạng xã hội (Khách hàng):
Hệ thống hỗ trợ 3 hình thức đăng nhập mạng xã hội dành cho Khách hàng:
- **Google / Gmail**: Đăng nhập bằng tài khoản Gmail của Google (có sẵn tài khoản mẫu 1-click hoặc nhập bất kỳ Gmail nào).
- **Facebook**: Đăng nhập thông qua tài khoản Facebook.
- **Zalo**: Đăng nhập thông qua tài khoản Zalo hoặc Số điện thoại.
*(Khi đăng nhập lần đầu qua Google/Facebook/Zalo, hệ thống tự động khởi tạo tài khoản Khách hàng, giỏ hàng và thiết lập sở thích ăn uống trong SQL Server)*.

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
- `node backend/test-real-oauth.js`: **Kiểm thử 6 kịch bản OAuth 2.0 / OpenID Connect thực tế** (xác minh chữ ký số Google, Facebook Graph API, Zalo PKCE & chống giả mạo token).
- `node backend/test-api.js`: Kiểm thử 15 API Endpoints chính (Auth, Menu, Order, Deliveries, Stats).
- `node backend/test-social.js`: Kiểm thử Đăng nhập Mạng xã hội và lưu trữ vào SQL Server.
- `node backend/test-ai.js`: Kiểm thử 3 kịch bản AI Recommendation và AI Chatbot.
- `node backend/test-e2e.js`: Mô phỏng luồng nghiệp vụ khép kín từ Khách đặt ➔ Bếp nấu ➔ Shipper giao ➔ Doanh thu Admin.
- `powershell verify-stage3.ps1`: Kiểm tra build Frontend và kết nối CSDL.
- `powershell verify-stage4.ps1`: Kiểm tra tích hợp tổng thể AI và Frontend.

---

## 🔐 8. CHI TIẾT KỸ THUẬT OAUTH 2.0 / OPENID CONNECT CHÍNH THỨC

Hệ thống triển khai chuẩn xác thực mạng xã hội theo đúng tiêu chuẩn công nghiệp:
- **Nguyên tắc cốt lõi**: Phía client (frontend) **tuyệt đối không được gửi trực tiếp thông tin profile giả mạo**. Frontend chỉ đóng vai trò chuyển tiếp mã ủy quyền (`code`) hoặc `id_token` do nhà cung cấp cấp phát. Toàn bộ quá trình giải mã, kiểm tra chữ ký số, gọi API và kiểm tra tính hợp lệ (`aud`, `app_id`, `state`, `code_verifier`) đều do **Backend** thực hiện.

### A. Nguồn tài liệu chính thức đã đối chiếu:
1. **Google Identity Services (OpenID Connect)**:
   - Tài liệu: [Google Identity Services Web Overview](https://developers.google.com/identity/gsi/web/guides/overview)
   - Xác minh chữ ký số và token phía server: Thư viện chính thức `google-auth-library` (`OAuth2Client.verifyIdToken`).
   - Định danh duy nhất: Claim `sub` của Google Token.
2. **Facebook Login (Meta Graph API v21.0)**:
   - Tài liệu: [Facebook Login Manually Build a Login Flow](https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow)
   - Kiểm tra tính toàn vẹn: Gọi endpoint `/debug_token` với App Access Token để xác nhận `app_id` thuộc F&B Chain và token chưa bị thu hồi.
   - Định danh duy nhất: Trường `id` của Facebook Graph API.
   - *Lưu ý về môi trường*: Ứng dụng Facebook ở chế độ Development chỉ cho phép đăng nhập đối với các tài khoản được gán vai trò Admin / Developer / Tester trong Meta for Developers.
3. **Zalo Social API (OAuth 2.0 with PKCE)**:
   - Tài liệu: [Zalo Developers Social API](https://developers.zalo.me/docs/social-api/tai-lieu/dang-nhap-post-6428)
   - Bảo mật PKCE: Mã hóa `code_challenge` bằng thuật toán SHA-256 base64url từ `code_verifier` ngẫu nhiên 43-128 ký tự.
   - Đổi mã tại endpoint `https://oauth.zaloapp.com/v4/access_token` kèm header `secret_key`.
   - Định danh duy nhất: Trường `id` của Zalo Profile (do Zalo mặc định không cung cấp email).

### B. Cấu trúc Bảng Cơ Sở Dữ Liệu `dbo.UserSocialAccounts`:
Bảng chuyên dụng liên kết đa tài khoản mạng xã hội:
```sql
CREATE TABLE dbo.UserSocialAccounts (
    SocialAccountId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL FOREIGN KEY REFERENCES dbo.Users(UserId) ON DELETE CASCADE,
    Provider NVARCHAR(30) NOT NULL, -- 'GOOGLE', 'FACEBOOK', 'ZALO'
    ProviderId NVARCHAR(100) NOT NULL, -- Google sub, Facebook id, Zalo id
    Email NVARCHAR(100) NULL,
    CreatedAt DATETIME2(0) NOT NULL DEFAULT (SYSDATETIME()),
    CONSTRAINT UQ_UserSocialAccounts_Provider_ProviderId UNIQUE (Provider, ProviderId),
    CONSTRAINT CK_UserSocialAccounts_Provider CHECK (Provider IN (N'GOOGLE', N'FACEBOOK', N'ZALO'))
);
```
- Khi người dùng đăng nhập bằng Google/Facebook/Zalo:
  * Nếu `(Provider, ProviderId)` đã tồn tại trong `UserSocialAccounts` ➔ Đăng nhập ngay.
  * Nếu chưa có nhưng `Email` đã tồn tại trong `Users` ➔ Tự động liên kết tài khoản mạng xã hội vào User đó.
  * Nếu là khách mới hoàn toàn (kể cả trường hợp không có email như Zalo/Facebook) ➔ Tạo tài khoản `Users` với vai trò `CUSTOMER`, tự động gán email định danh duy nhất `${provider}_${providerId}@social.fnb.local`, khởi tạo giỏ hàng `Carts` và sở thích ăn uống `CustomerPreferences` trong SQL Server.

---
*Đồ án tốt nghiệp được xây dựng chuẩn mực, tuân thủ nguyên tắc Clean Architecture, Parameterized Query chống SQL Injection, mật khẩu mã hoá Bcrypt và phân quyền JWT.*
