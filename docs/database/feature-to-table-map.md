# BẢNG ÁNH XẠ CHỨC NĂNG HỆ THỐNG VÀO CƠ SỞ DỮ LIỆU
*(Tài liệu phục vụ Chương 2.5: Thiết kế Cơ sở dữ liệu - Đồ án Tốt nghiệp)*

> **Hệ thống:** Quản lý chuỗi cửa hàng F&B kết hợp ứng dụng giao hàng và trợ lý AI gợi ý món ăn  
> **Database:** `FnbChainDB` (Microsoft SQL Server)

Bảng ánh xạ dưới đây phân tích chi tiết mối quan hệ giữa các chức năng nghiệp vụ của hệ thống (frontend/backend) và 26 bảng dữ liệu, 7 views trong cơ sở dữ liệu.

---

## BẢNG TỔNG HỢP ÁNH XẠ TỔNG QUAN

| Mã CN | Chức năng nghiệp vụ hệ thống | Vai trò sử dụng | Bảng chính tác động | Bảng liên quan / Views |
|---|---|---|---|---|
| **F01** | Đăng ký, Đăng nhập, Quản lý tài khoản | ALL | `Users` | `Roles`, `Employees` |
| **F02** | Quản lý sổ địa chỉ giao hàng | CUSTOMER | `CustomerAddresses` | `Users` |
| **F03** | Thiết lập khẩu vị & hồ sơ sở thích | CUSTOMER | `CustomerPreferences` | `Users` |
| **F04** | Quản lý mạng lưới chi nhánh & nhân sự | ADMIN | `Branches`, `Employees` | `Users`, `Roles` |
| **F05** | Quản lý danh mục & món ăn toàn chuỗi | ADMIN | `Categories`, `MenuItems`, `Tags`, `MenuItemTags` | `vw_MenuItemPopularity` |
| **F06** | Tùy biến thực đơn & giá bán theo chi nhánh | BRANCH_MANAGER | `BranchMenuItems` | `MenuItems`, `Branches`, `vw_BranchMenu` |
| **F07** | Quản lý định lượng món ăn (BOM) | ADMIN | `MenuItemIngredients` | `MenuItems`, `Ingredients` |
| **F08** | Quản lý tồn kho & cảnh báo nguyên liệu | BRANCH_MANAGER, STAFF | `BranchInventory`, `InventoryTransactions` | `Ingredients`, `Branches`, `vw_BranchLowStock` |
| **F09** | Chọn món, thêm giỏ hàng đa chi nhánh | CUSTOMER | `Carts`, `CartItems` | `MenuItems`, `Branches`, `vw_BranchMenu` |
| **F10** | Đặt hàng & Khởi tạo thanh toán | CUSTOMER | `Orders`, `OrderItems`, `OrderStatusHistory`, `Payments` | `Carts`, `CartItems`, `vw_OrderSummary` |
| **F11** | Xử lý thanh toán cổng VNPay Sandbox | BACKEND, CUSTOMER | `Payments`, `Orders`, `PaymentCallbackLogs` | `OrderStatusHistory`, `vw_PaymentSummary` |
| **F12** | Xử lý thanh toán cổng MoMo Sandbox | BACKEND, CUSTOMER | `Payments`, `Orders`, `PaymentCallbackLogs` | `OrderStatusHistory`, `vw_PaymentSummary` |
| **F13** | Xử lý đơn hàng COD tại quầy / khi giao | STAFF, SHIPPER | `Orders`, `Payments`, `OrderStatusHistory` | `vw_PaymentSummary` |
| **F14** | Điều phối đơn & Theo dõi Shipper giao hàng | STAFF, SHIPPER | `Deliveries`, `Orders`, `OrderStatusHistory` | `Users` |
| **F15** | Trò chuyện với Trợ lý AI tư vấn món ăn | CUSTOMER | `ChatSessions`, `ChatMessages` | `MenuItems`, `Categories`, `Tags`, `vw_CustomerOrderHistory` |
| **F16** | AI gợi ý món ăn theo lịch sử & ngữ cảnh | CUSTOMER | `Recommendations` | `MenuItems`, `CustomerPreferences`, `vw_CustomerOrderHistory`, `vw_MenuItemPopularity` |
| **F17** | Báo cáo doanh thu & Thống kê kinh doanh | ADMIN, BRANCH_MANAGER | `Orders`, `OrderItems` | `vw_BranchDailyRevenue`, `vw_MenuItemPopularity`, `vw_OrderSummary` |

---

## CHI TIẾT TỪNG PHÂN HỆ VÀ LUỒNG DỮ LIỆU ĐẶC THÙ

### 1. Phân hệ Xác thực & Phân quyền người dùng (F01 - F03)
- **F01 (Xác thực tài khoản):**
  - Khi đăng ký: Backend kiểm tra duy nhất `Email` và `Phone`, băm mật khẩu qua `bcryptjs` rồi ghi vào `Users` với `RoleId` mặc định là `CUSTOMER` (5).
  - Khi đăng nhập: Backend đọc `PasswordHash`, xác thực qua `bcrypt.compareSync`. Nếu hợp lệ thì cập nhật `LastLoginAt = SYSDATETIME()`.
- **F02 (Sổ địa chỉ):**
  - Cho phép khách lưu nhiều địa chỉ nhận hàng (`CustomerAddresses`). Khi đặt một địa chỉ làm mặc định (`IsDefault = 1`), Backend cập nhật các địa chỉ còn lại của user về `IsDefault = 0` trong 1 transaction.
- **F03 (Khẩu vị & Dị ứng):**
  - Lưu tại `CustomerPreferences`. Các trường `IsVegetarian`, `MaxSpicyLevel`, `Notes` được truyền vào prompt của AI khi khách mở khung chat hoặc trang chủ để lọc danh sách món ăn phù hợp.

---

### 2. Phân hệ Quản trị Thực đơn & Kho hàng đa chi nhánh (F04 - F08)
- **F04 (Chi nhánh & Nhân sự):**
  - Bảng `Branches` lưu thông tin tọa độ `Latitude`, `Longitude` để tính khoảng cách giao hàng trên bản đồ và giờ mở/đóng cửa (`OpenTime`, `CloseTime`).
  - `Employees` liên kết 1-1 với `Users` và N-1 với `Branches` để phân quyền quản lý từng cơ sở.
- **F05 & F06 (Thực đơn linh hoạt theo cơ sở):**
  - Danh mục chuẩn toàn chuỗi quản lý tại `Categories`, `MenuItems`, `Tags`, `MenuItemTags`.
  - Mỗi chi nhánh có một bảng `BranchMenuItems` độc lập:
    * Cho phép bật/tắt bán từng món (`IsAvailable = 0` khi chi nhánh hết món trong ngày).
    * Cho phép điều chỉnh giá bán riêng (`PriceOverride`) tùy theo chi phí mặt bằng của từng quận (ví dụ Quận 1 có giá cao hơn).
  - Tầng API đọc thực đơn chi nhánh thông qua View `vw_BranchMenu` để tự động lấy `EffectivePrice = ISNULL(PriceOverride, BasePrice)`.
- **F07 & F08 (Công thức chế biến & Quản trị tồn kho):**
  - Bảng `MenuItemIngredients` lưu định lượng (BOM - Bill of Materials).
  - Tồn kho thực tế quản lý tại `BranchInventory`. View `vw_BranchLowStock` tự động lọc các nguyên liệu có `QuantityOnHand <= MinThreshold` để gửi thông báo cảnh báo nhập hàng cho quản lý chi nhánh.
  - Mỗi lần nhập nguyên liệu, kiểm kê hoặc hao hụt, một bản ghi được tạo trong `InventoryTransactions`.

---

### 3. Phân hệ Giỏ hàng & Quy trình Đặt hàng (F09 - F10)
- **F09 (Giỏ hàng):**
  - Quản lý tại `Carts` (1 user - 1 cart) và `CartItems`. Ràng buộc `ON DELETE CASCADE` giúp xóa sạch item khi giỏ hàng được làm mới hoặc hoàn tất đặt hàng.
- **F10 (Tạo đơn hàng):**
  - Backend mở một Database Transaction:
    1. Kiểm tra tồn kho tại chi nhánh qua `BranchInventory`.
    2. Ghi bản ghi vào `Orders` với mã đơn `OrderCode` dạng `FB{yyyyMMdd}-{STT}`.
    3. Snapshot giá bán và tên món vào `OrderItems` (`ItemName`, `UnitPrice`, `Quantity`).
    4. Ghi lịch sử chuyển trạng thái đầu tiên vào `OrderStatusHistory`.
    5. Khởi tạo bản ghi thanh toán tương ứng trong `Payments`.
    6. Nếu là đơn `DELIVERY`, ghi bản ghi ban đầu vào `Deliveries` với trạng thái `ASSIGNED`.
    7. Xóa sạch các món trong `CartItems`.

---

### 4. Luồng Thanh toán Cổng Trực tuyến: VNPay & MoMo Sandbox (F11 - F13)

Đây là phân hệ trọng tâm được thiết kế chặt chẽ, đảm bảo tính bất biến của tiền tệ, tính toàn vẹn và chống tấn công giả mạo (Man-In-The-Middle / Replay Attack).

#### 4.1. Luồng tạo link thanh toán (Initiate Payment)
1. Khách chọn phương thức thanh toán `VNPAY` hoặc `MOMO`.
2. Backend tạo đơn hàng với:
   - `Orders.Status = 'AWAITING_PAYMENT'`
   - `Orders.PaymentStatus = 'PENDING'`
3. Backend tạo bản ghi `Payments`:
   - `Provider`: `VNPAY` hoặc `MOMO`
   - `Amount`: bằng `Orders.TotalAmount` (VND thực tế)
   - `Status`: `PENDING`
   - `TxnRef`: Mã tham chiếu duy nhất sinh ra cho cổng
   - `ExpiresAt`: `SYSDATETIME() + 15 phút`
4. Backend ký HMAC-SHA512 (với VNPay) hoặc HMAC-SHA256 (với MoMo) bằng SecretKey trong `.env`, tạo PaymentUrl và trả về cho ứng dụng React.js chuyển hướng khách hàng.

#### 4.2. Luồng xử lý Callback Return URL & IPN (Webhook)
1. **Tiếp nhận gói tin:** Khi cổng thanh toán redirect khách về (Return URL) hoặc gọi ngầm Server-to-Server (IPN), Backend ghi nhận ngay toàn bộ Payload thô vào `PaymentCallbackLogs` với `ReceivedAt = SYSDATETIME()`.
2. **Kiểm tra chữ ký (Signature Verification):**
   - Backend tính toán lại mã băm kiểm tra với SecretKey trong `.env`.
   - Nếu sai chữ ký: Cập nhật `PaymentCallbackLogs.SignatureValid = 0`, `ProcessResult = 'REJECTED'`, lập tức từ chối và ngắt xử lý (chống giả mạo tham số).
   - Nếu hợp lệ: Cập nhật `SignatureValid = 1`.
3. **Đối soát giao dịch:**
   - Tra cứu bản ghi `Payments` theo `TxnRef`.
   - Kiểm tra số tiền `Amount` trong DB có khớp với số tiền cổng thanh toán trả về hay không.
   - Kiểm tra `ProviderTransactionNo` để tránh ghi nhận trùng lặp (đã được bảo vệ thêm bởi Unique Filtered Index `UQ_Payments_Provider_ProviderTransactionNo`).
4. **Cập nhật trạng thái thành công (Idempotent Transaction):**
   - Cập nhật `Payments`: `Status = 'SUCCESS'`, `PaidAt = SYSDATETIME()`, `ProviderTransactionNo`, `ResponseCode`.
   - Cập nhật `Orders`: `Status = 'PENDING'`, `PaymentStatus = 'PAID'`, `PaidAt = SYSDATETIME()`.
   - Ghi nhật ký vào `OrderStatusHistory`.
   - Trừ kho nguyên liệu: Backend duyệt công thức `MenuItemIngredients` của từng món trong đơn và trừ tương ứng trên `BranchInventory`, đồng thời ghi vết `ORDER_USE` vào `InventoryTransactions`.

#### 4.3. Xử lý Thử lại khi Thanh toán Thất bại / Hết hạn (Payment Retry)
- Nếu giao dịch thanh toán thất bại (khách hủy, không đủ số dư) hoặc quá 15 phút không thanh toán:
  - Bản ghi `Payments` cũ chuyển trạng thái `FAILED` hoặc `EXPIRED`.
  - Khách hàng có thể bấm "Thanh toán lại" trên App: Hệ thống sinh một bản ghi `Payments` MỚI với `TxnRef` mới gắn vào cùng `OrderId` đó mà không cần tạo lại đơn hàng mới.
  - Đơn hàng chỉ bị hủy (`Orders.Status = 'CANCELLED'`) khi khách chủ động hủy hoặc quá thời gian chờ tối đa của hệ thống.

---

### 5. Phân hệ Điều phối & Giao nhận hàng (F14)
- Áp dụng riêng cho đơn có `OrderType = 'DELIVERY'`.
- Bảng `Deliveries` liên kết 1-1 với `Orders`:
  - `AssignedBy`: Quản lý hoặc Thu ngân phân công đơn cho Shipper.
  - `ShipperId`: Tài khoản Shipper nhận đơn.
  - Các mốc thời gian: `AssignedAt` -> `PickedUpAt` (rời quán) -> `DeliveredAt` (giao xong).
  - Vị trí thời gian thực: `CurrentLatitude`, `CurrentLongitude`, `LocationUpdatedAt` được cập nhật định kỳ từ GPS của ứng dụng Shipper để khách hàng theo dõi trực tiếp vị trí đơn hàng trên bản đồ.

---

### 6. Phân hệ Trợ lý AI Gợi ý Món ăn & Chatbot (F15 - F16)
- **F15 (Chatbot tư vấn ẩm thực):**
  - Khách mở phiên chat -> Sinh `ChatSessions`.
  - Các tin nhắn câu hỏi và phản hồi của bot ghi vào `ChatMessages`.
  - Dữ liệu cung cấp làm ngữ cảnh (Context) cho mô hình ngôn ngữ lớn (OpenAI / Gemini API) bao gồm:
    * Thông tin khẩu vị của khách: `CustomerPreferences`.
    * Lịch sử gọi món của khách: View `vw_CustomerOrderHistory`.
    * Thực đơn hiện có tại chi nhánh gần khách nhất: View `vw_BranchMenu`.
    * Đặc tính dinh dưỡng của món: `Calories`, `SpicyLevel`, `IsVegetarian`, `PrepTimeMinutes` và danh sách `Tags`.
- **F16 (Đề xuất món ăn thông minh):**
  - Các gợi ý món sinh ra từ AI được lưu vào bảng `Recommendations` kèm điểm tin cậy `Score` (0.0000 - 1.0000), nguồn gốc `Source` (`HISTORY`, `CHAT`, `POPULAR`) và lý do gợi ý `Reason`.
  - Hệ thống theo dõi phản hồi thực tế của người dùng:
    * `WasClicked = 1`: Khách quan tâm bấm vào xem chi tiết món.
    * `WasOrdered = 1`: Khách ra quyết định mua món được đề xuất.
  - Dữ liệu này giúp đánh giá hiệu quả thuật toán gợi ý (tính toán CTR và tỷ lệ chuyển đổi đơn hàng).

---

### 7. Phân hệ Báo cáo & Phân tích Doanh thu (F17)
- Hệ thống tận dụng các View tính toán trước để cung cấp dữ liệu tức thì cho Dashboard quản trị viên:
  - `vw_BranchDailyRevenue`: Biểu đồ doanh thu theo chi nhánh, theo từng ngày và phân tích tỷ trọng giữa các phương thức thanh toán (COD vs VNPay vs MoMo).
  - `vw_MenuItemPopularity`: Danh sách món bán chạy nhất hệ thống (Top Seller) theo số lượng và doanh thu, hỗ trợ bộ phận vận hành đưa ra chiến lược kinh doanh và nhập hàng.
  - `vw_OrderSummary`: Trang theo dõi tổng hợp đơn hàng toàn chuỗi theo thời gian thực.
