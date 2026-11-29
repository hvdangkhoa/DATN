# TÀI LIỆU HƯỚNG DẪN CƠ SỞ DỮ LIỆU FNBCHAINDB
**Đồ án tốt nghiệp:** "Xây dựng hệ thống quản lý chuỗi cửa hàng F&B kết hợp ứng dụng giao hàng và trợ lý AI gợi ý món ăn"

---

## 1. TỔNG QUAN & CẤU TRÚC THƯ MỤC

Hệ thống cơ sở dữ liệu `FnbChainDB` được thiết kế theo chuẩn phân rã chuẩn hóa (3NF), tối ưu hóa cho Microsoft SQL Server 2019 trở lên (tương thích hoàn toàn với bản miễn phí **SQL Server Express**).

```text
database/
├── 01_create_database.sql       # Khởi tạo DB FnbChainDB với collation Vietnamese_CI_AS
├── 02_create_tables.sql         # Tạo 26 bảng dữ liệu và toàn bộ ràng buộc (PK, FK, UQ, CK, DF)
├── 03_create_indexes_views.sql  # Tạo Index tối ưu hiệu năng và 7 View nghiệp vụ
├── 04_seed_data.sql             # Nạp dữ liệu mẫu xác định (deterministic) 84 đơn hàng
├── 05_create_app_login.sql      # Tạo tài khoản fnb_app cho Backend (Least Privilege)
├── 06_verify.sql                # Script kiểm thử toàn vẹn dữ liệu, ràng buộc và Views
├── 99_drop_database.sql         # Script dọn dẹp môi trường (Chỉ dùng cho Development)
├── run-all.ps1                  # PowerShell script chạy tự động toàn bộ quy trình
├── README.md                    # Tài liệu hướng dẫn chi tiết
└── tools/
    ├── hash-password.js         # Tiện ích băm và xác thực mật khẩu Bcrypt (cost 10)
    ├── package.json
    └── node_modules/
docs/database/
├── erd.mmd                      # Sơ đồ thực thể - quan hệ dạng Mermaid (26 bảng)
├── data-dictionary.md           # Từ điển dữ liệu chi tiết và sơ đồ trạng thái văn bản
└── feature-to-table-map.md      # Bảng ánh xạ chức năng hệ thống phục vụ Chương 2.5 đồ án
```

---

## 2. BẢNG THÔNG SỐ KẾT NỐI

| Thông số | Môi trường Localhost (Mặc định) | Ghi chú kỹ thuật |
|---|---|---|
| **Hệ quản trị CSDL** | Microsoft SQL Server 2019 / 2022 / 2025 | Tương thích SQL Express & Developer Edition |
| **Database Name** | `FnbChainDB` | Tên CSDL hệ thống |
| **Collation** | `Vietnamese_CI_AS` | Hỗ trợ tìm kiếm tiếng Việt không phân biệt hoa/thường |
| **Server Address** | `localhost` hoặc `localhost,14333` | Cổng mặc định SQL Server là `1433` (hoặc `14333` nếu chạy Docker) |
| **Isolation Level** | `READ_COMMITTED_SNAPSHOT ON` | Giảm lock contention, tránh hiện tượng deadlock khi gọi API |
| **Recovery Model** | `SIMPLE` | Tối ưu dung lượng Log file cho môi trường phát triển |
| **SQL App Login** | `fnb_app` | Tài khoản dành cho Backend Node.js kết nối |
| **App Roles** | `db_datareader`, `db_datawriter`, `EXECUTE` | Nguyên tắc đặc quyền tối thiểu (**KHÔNG cấp db_owner**) |
| **Mật khẩu Demo User** | `Fnb@2026` | Dùng chung cho cả 22 tài khoản người dùng mẫu |
| **Bcrypt Hash Demo** | `$2b$10$29tTx3bTxmyDMpf2YtDSUOAmIwoDLOjN3rgtcnPhIN30qnIDeDN4i` | Băm chuẩn Bcrypt factor 10 sinh bởi `hash-password.js` |

---

## 3. QUY ƯỚC ĐƠN VỊ TIỀN TỆ (VND)

- **Lưu trữ trong CSDL:** Kiểu `DECIMAL(18,0)` với ràng buộc `CHECK (Amount >= 0)`.
- **Số tiền luôn lưu theo ĐỒNG thực tế:** Ví dụ món ăn trị giá 55.000 VNĐ sẽ được lưu nguyên giá trị `55000` (không có phần thập phân, không lưu cent).
- **Lưu ý đối với cổng VNPay:** Cổng thanh toán VNPay quy định tham số `vnp_Amount` gửi đi phải được **nhân với 100** (ví dụ 55.000 VNĐ gửi đi là `5500000`).
  > **Quan trọng:** Việc nhân 100 khi gọi sang VNPay và chia lại 100 khi nhận Callback/IPN là **trách nhiệm của tầng Backend API**, cơ sở dữ liệu luôn lưu giữ giá trị thực tế của giao dịch.

---

## 4. HƯỚNG DẪN CÀI ĐẶT & THỰC THI TRÊN WINDOWS 11

### Cách 1: Chạy tự động bằng PowerShell Script (Khuyên dùng)

Mở **PowerShell** (Run as Administrator nếu cần) tại thư mục gốc của đồ án:

```powershell
# 1. Cho phép chạy script nếu gặp chính sách bảo mật PowerShell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

# 2. Chạy toàn bộ quy trình với Windows Authentication (kết nối SQL Server mặc định localhost)
.\database\run-all.ps1 -UseWindowsAuth -Server "localhost"

# HOẶC: Chạy với tài khoản sa và chỉ định cổng tùy chọn
.\database\run-all.ps1 -Server "localhost,14333" -SqlUser "sa" -SqlPassword "YourPassword!" -AppPassword "AppSecret@2026"
```

### Cách 2: Chạy thủ công từng bước bằng `sqlcmd`

Nếu muốn kiểm soát từng file SQL:

```powershell
# Bước 1: Tạo database
sqlcmd -S localhost -E -b -I -C -i database/01_create_database.sql

# Bước 2: Tạo 26 bảng
sqlcmd -S localhost -E -b -I -C -i database/02_create_tables.sql

# Bước 3: Tạo Indexes và 7 Views
sqlcmd -S localhost -E -b -I -C -i database/03_create_indexes_views.sql

# Bước 4: Nạp dữ liệu mẫu
sqlcmd -S localhost -E -b -I -C -i database/04_seed_data.sql

# Bước 5: Tạo Login fnb_app cho Backend (truyền biến AppPassword)
sqlcmd -S localhost -E -b -I -C -v AppPassword="AppSecret@2026" -i database/05_create_app_login.sql

# Bước 6: Chạy kiểm thử toàn diện
sqlcmd -S localhost -E -b -I -C -i database/06_verify.sql
```

### Cách 3: Sử dụng công cụ băm mật khẩu `hash-password.js`

Thư mục `database/tools/` cung cấp công cụ tạo và kiểm tra chuỗi hash Bcrypt:

```powershell
# Di chuyển vào thư mục tools
cd database/tools

# Băm mật khẩu mặc định (Fnb@2026)
node hash-password.js

# Băm mật khẩu tùy chỉnh bất kỳ
node hash-password.js "MyCustomPassword123!"

# Kiểm tra xác thực (Verify) chuỗi hash với mật khẩu plain-text
node hash-password.js --verify "Fnb@2026" "$2b$10$29tTx3bTxmyDMpf2YtDSUOAmIwoDLOjN3rgtcnPhIN30qnIDeDN4i"
```

---

## 5. GIẢ ĐỊNH THIẾT KẾ (ASSUMPTIONS)

1. **Quy mô chuỗi mô phỏng:** 1 chuỗi F&B gồm 3 chi nhánh tại TP.HCM (Quận 1, Quận 3, Bình Thạnh).
2. **Cơ chế thanh toán:**
   - Hỗ trợ 3 phương thức: `COD` (tiền mặt), `VNPAY` và `MOMO` (sandbox cổng thanh toán trực tuyến).
   - Phạm vi **không bao gồm API hoàn tiền tự động** (chỉ thiết kế sẵn trạng thái `REFUNDED` để sẵn sàng mở rộng nghiệp vụ trong tương lai).
   - Mỗi đơn hàng online có thể có nhiều bản ghi thanh toán trong bảng `Payments` để phục vụ khách hàng thanh toán lại (Retry) khi giao dịch trước đó bị hủy hoặc hết hạn thời gian chờ (15 phút).
3. **Phạm vi Trợ lý AI:**
   - Trợ lý AI chỉ tập trung vào 2 nhiệm vụ: **Chatbot tư vấn chọn món** và **Gợi ý món ăn thông minh** dựa trên lịch sử đặt hàng, khẩu vị khách hàng và đặc tính món.
   - Không thực hiện dự báo doanh thu/tồn kho nâng cao hoặc nhận diện hình ảnh món ăn bằng AI.
4. **Logic nghiệp vụ phân tầng:**
   - Nghiệp vụ đặt món, trừ kho tồn và xử lý callback/IPN thanh toán được thực hiện bằng **Database Transaction tại tầng Backend Node.js + Express.js**.
   - Cơ sở dữ liệu tuân thủ chuẩn thiết kế sạch: **Không sử dụng Stored Procedure nghiệp vụ hoặc Trigger**, giúp kiến trúc dễ bảo trì và mở rộng microservices.
5. **Dữ liệu tọa độ GPS:** Tọa độ của các chi nhánh và khách hàng trong `04_seed_data.sql` là tọa độ địa lý mẫu thực tế tại TP.HCM dùng để demo trực quan trên bản đồ.

---

## 6. ĐỀ XUẤT BỔ SUNG CHO TƯƠNG LAI (FUTURE ENHANCEMENTS)

Nếu mở rộng đề tài thành sản phẩm thương mại thực tế, khuyến nghị bổ sung các bảng sau:
1. **`Vouchers` & `OrderDiscounts`:** Quản lý mã khuyến mãi, chiến dịch giảm giá, điều kiện áp dụng tối thiểu và số lượt sử dụng tối đa của từng khách.
2. **`Reviews` & `ReviewImages`:** Đánh giá chất lượng món ăn (1-5 sao) và nhận xét của khách hàng sau khi đơn hàng hoàn tất (`COMPLETED`).
3. **`Suppliers` & `PurchaseOrders`:** Quản lý danh sách nhà cung ứng nguyên liệu, đơn đặt hàng nhập kho định kỳ và giá nhập nguyên vật liệu.
4. **`BranchWorkingHours`:** Cấu hình lịch mở/đóng cửa linh hoạt theo ngày lễ, Tết hoặc sự kiện đặc biệt của từng chi nhánh.
5. **`SystemAuditLogs`:** Nhật ký kiểm toán ghi vết các thao tác nhạy cảm (đổi giá món, điều chỉnh tồn kho, khóa tài khoản nhân viên).

---

## 7. CẤU HÌNH CỔNG THANH TOÁN NẰM NGOÀI DATABASE

Theo tiêu chuẩn an ninh thông tin OWASP, **tuyệt đối không lưu trữ khóa bí mật** (`SecretKey`, `HashSecret`, `AccessKey`...) trong các bảng của cơ sở dữ liệu hoặc trong mã nguồn script SQL.

Các thông số này được lưu trữ độc lập tại file `.env` của tầng Backend API Node.js. Dưới đây là danh sách tên biến môi trường chuẩn cần cấu hình:

```env
# ============================================================================
# CẤU HÌNH KẾT NỐI DATABASE FNB CHAIN (SQL SERVER)
# ============================================================================
DB_SERVER=localhost
DB_PORT=1433
DB_NAME=FnbChainDB
DB_USER=fnb_app
DB_PASSWORD=<AppPassword_Cung_Cap_Khi_Chay_Script_05>
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true

# ============================================================================
# CẤU HÌNH CỔNG THANH TOÁN VNPAY (MÔI TRƯỜNG SANDBOX)
# ============================================================================
VNPAY_TMN_CODE=<Ma_Website_Do_VNPay_Cap>
VNPAY_HASH_SECRET=<Chuoi_Bi_Mat_Tao_Checksum_SHA512>
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_API_URL=https://sandbox.vnpayment.vn/merchant_webapi/api/transaction
VNPAY_RETURN_URL=http://localhost:3000/payment/vnpay/callback
VNPAY_IPN_URL=http://your-backend-domain.com/api/v1/payments/vnpay/ipn

# ============================================================================
# CẤU HÌNG CỔNG THANH TOÁN MOMO (MÔI TRƯỜNG SANDBOX)
# ============================================================================
MOMO_PARTNER_CODE=<Ma_Doi_Tac_Do_MoMo_Cap>
MOMO_ACCESS_KEY=<Access_Key_Do_MoMo_Cap>
MOMO_SECRET_KEY=<Chuoi_Bi_Mat_Tao_Chu_Ky_HMAC_SHA256>
MOMO_ENDPOINT=https://test-payment.momo.vn/v2/gateway/api/create
MOMO_RETURN_URL=http://localhost:3000/payment/momo/callback
MOMO_IPN_URL=http://your-backend-domain.com/api/v1/payments/momo/ipn

# ============================================================================
# CẤU HÌNH AI TRỢ LÝ ẨM THỰC (OPENAI / GEMINI API)
# ============================================================================
AI_PROVIDER=gemini # hoặc openai
GEMINI_API_KEY=<Khoa_API_Google_AI_Studio>
OPENAI_API_KEY=<Khoa_API_OpenAI>
```

---

## 8. XỬ LÝ LỖI THƯỜNG GẶP (TROUBLESHOOTING)

1. **Lỗi `Cannot open database "FnbChainDB" requested by the login`:**
   - *Nguyên nhân:* Chưa chạy script `01_create_database.sql` hoặc dịch vụ SQL Server chưa online.
   - *Khắc phục:* Mở SQL Server Configuration Manager kiểm tra service `SQL Server (MSSQLSERVER)` hoặc `SQL Server (SQLEXPRESS)` đã ở trạng thái `Running`.
2. **Lỗi `File run-all.ps1 cannot be loaded because running scripts is disabled`:**
   - *Nguyên nhân:* Chính sách thực thi PowerShell mặc định của Windows chặn chạy script.
   - *Khắc phục:* Chạy lệnh `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` trước khi gọi script.
3. **Lỗi `sqlcmd: The term 'sqlcmd' is not recognized`:**
   - *Nguyên nhân:* Công cụ `sqlcmd` chưa có trong biến môi trường PATH.
   - *Khắc phục:* Cài đặt `sqlcmd` thông qua winget: `winget install Microsoft.Sqlcmd` hoặc mở terminal mới để nhận biến môi trường.
4. **Lỗi sai lệch ký tự tiếng Việt khi truy vấn trực tiếp:**
   - *Nguyên nhân:* Quên tiền tố `N` trước chuỗi ký tự Unicode tiếng Việt.
   - *Khắc phục:* Luôn dùng cú pháp `N'Chuỗi tiếng Việt'` trong tất cả các câu lệnh SQL.
