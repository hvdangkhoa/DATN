# TỪ ĐIỂN DỮ LIỆU HỆ THỐNG QUẢN LÝ CHUỖI F&B (DATA DICTIONARY)

> **Dự án:** Hệ thống quản lý chuỗi cửa hàng F&B kết hợp ứng dụng giao hàng và trợ lý AI gợi ý món ăn.  
> **Cơ sở dữ liệu:** `FnbChainDB` | **Hệ quản trị:** Microsoft SQL Server (2019+ / Express / Standard)  
> **Collation:** `Vietnamese_CI_AS` | **Quy mô mô phỏng:** 1 chuỗi, 3 chi nhánh tại TP.HCM.

---

## 1. NGUYÊN TẮC THIẾT KẾ & QUY ƯỚC KỸ THUẬT

1. **Quy ước đơn vị tiền tệ (VND):**
   - Kiểu dữ liệu: `DECIMAL(18,0)` với ràng buộc `CHECK >= 0`.
   - **Lưu trữ đúng giá trị thực tế theo Đồng (VND):** Ví dụ món 55.000đ được lưu nguyên giá trị `55000` trong cơ sở dữ liệu (không lưu cent hay nhân 100).
   - **Lưu ý tích hợp cổng VNPay:** Theo tài liệu kỹ thuật VNPay, tham số `vnp_Amount` yêu cầu nhân 100 (55.000đ -> `5500000`). Việc nhân 100 này **do tầng Backend xử lý** khi tạo URL chuyển hướng và chia lại 100 khi nhận IPN/Return callback. Cơ sở dữ liệu luôn giữ nguyên giá trị tiền VND thực.
2. **Quy ước thời gian:**
   - Dùng kiểu `DATETIME2(0)` giúp tiết kiệm lưu trữ, độ chính xác đến giây, mặc định `SYSDATETIME()`.
3. **Mối quan hệ giữa `Orders.PaymentStatus` và bảng `Payments`:**
   - Bảng `Payments` là **nguồn dữ liệu gốc (Single Source of Truth)** cho mọi giao dịch thanh toán. Một đơn hàng có thể có nhiều bản ghi trong `Payments` nếu khách thanh toán lại sau khi thất bại hoặc hết hạn.
   - Cột `Orders.PaymentStatus` là **bản tóm tắt trạng thái (Summary Cache)** của đơn hàng để tối ưu tốc độ đọc ở trang danh sách đơn.
   - Khi tạo đơn online (VNPAY/MOMO): `Orders.Status = 'AWAITING_PAYMENT'` và `Orders.PaymentStatus = 'PENDING'`. Khi cổng thanh toán xác nhận thành công qua IPN (bản ghi `Payments` chuyển `SUCCESS`), Backend transaction sẽ cập nhật `Orders.PaymentStatus = 'PAID'` và `Orders.Status = 'PENDING'` (hoặc `CONFIRMED`).
   - Đơn COD: Tạo ra với `Orders.Status = 'PENDING'`, `Orders.PaymentStatus = 'UNPAID'`. Khi shipper thu tiền giao hàng thành công sẽ chuyển thành `PAID` đồng thời bản ghi `Payments` (COD) chuyển `SUCCESS`.
4. **Nguyên tắc phân quyền & Bảo mật:**
   - Mọi mật khẩu người dùng được băm bằng thuật toán `bcrypt` (cost factor 10).
   - Tuyệt đối không lưu mã bí mật của cổng thanh toán (`HashSecret`, `AccessKey`, `PartnerCode`...) trong cơ sở dữ liệu. Chúng được cấu hình tại biến môi trường `.env` của Backend.

---

## 2. SƠ ĐỒ CHUYỂN DỊCH TRẠNG THÁI (STATE TRANSITIONS)

### 2.1. Sơ đồ trạng thái đơn hàng (`Orders.Status`)

```text
[Khởi tạo đơn hàng]
       |
       +---> (Nếu VNPAY/MOMO) --------> [AWAITING_PAYMENT]
       |                                      |
       |                   +------------------+------------------+
       |                   | (Thanh toán thành công)             | (Hết hạn 15p / Hủy)
       |                   v                                     v
       +---> (Nếu COD) ---> [PENDING]                       [CANCELLED]
                              |
                              v (Thu ngân/Hệ thống duyệt)
                         [CONFIRMED]
                              |
                              v (Bếp bắt đầu nấu)
                         [PREPARING]
                              |
                              v (Bếp làm xong)
                          [READY]
                              |
            +-----------------+-----------------+
            | (Đơn Giao hàng - DELIVERY)         | (Đơn Tự đến lấy - PICKUP)
            v                                   |
       [DELIVERING]                             |
            |                                   |
            +-----------------+-----------------+
                              |
                              v (Khách nhận hàng thành công)
                         [COMPLETED]
```

### 2.2. Sơ đồ trạng thái thanh toán (`Payments.Status`)

```text
                  +---> [INITIATED] (Backend sinh URL thanh toán)
                  |          |
                  |          v (Khách chuyển hướng sang Cổng VNPay/MoMo)
                  |     [PENDING]
                  |          |
      +-----------+----------+-----------+
      |                      |           |
(Quá 15 phút)        (Cổng báo lỗi)  (Cổng báo thành công)
      v                      v           v
  [EXPIRED]              [FAILED]    [SUCCESS]
      |                      |           |
      +-----------+----------+           v
                  |               (Đơn hàng hợp lệ)
                  v
         (Khách có thể tạo
         giao dịch thử lại)
```

---

## 3. CHI TIẾT 26 BẢNG DỮ LIỆU

### NHÓM A: NGƯỜI DÙNG & CHI NHÁNH

#### 1. Roles (Vai trò người dùng)
- **Mô tả:** Định nghĩa 5 vai trò phân quyền cốt lõi của toàn chuỗi F&B.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `RoleId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `RoleCode` | NVARCHAR(30) | No | UQ, CK (ADMIN, BRANCH_MANAGER, STAFF, SHIPPER, CUSTOMER) | | Mã định danh vai trò chuẩn |
| `RoleName` | NVARCHAR(50) | No | | | Tên hiển thị tiếng Việt của vai trò |

#### 2. Users (Tài khoản người dùng)
- **Mô tả:** Chứa thông tin đăng nhập và hồ sơ cá nhân của tất cả các đối tượng (nhân sự nội bộ và khách hàng).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `UserId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `RoleId` | INT | No | FK -> Roles(RoleId) | | Vai trò của tài khoản |
| `Email` | NVARCHAR(100) | No | UQ | | Email đăng nhập duy nhất |
| `PasswordHash` | NVARCHAR(255) | No | | | Chuỗi băm mật khẩu Bcrypt (cost 10) |
| `FullName` | NVARCHAR(100) | No | | | Họ và tên người dùng |
| `Phone` | NVARCHAR(20) | Yes | Filtered UQ (WHERE Phone IS NOT NULL) | | Số điện thoại liên lạc (duy nhất nếu có) |
| `AvatarUrl` | NVARCHAR(500) | Yes | | | Đường dẫn ảnh đại diện |
| `IsActive` | BIT | No | | 1 | Trạng thái hoạt động (1: Hoạt động, 0: Khóa) |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm tạo tài khoản |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm cập nhật hồ sơ gần nhất |
| `LastLoginAt` | DATETIME2(0) | Yes | | NULL | Thời điểm đăng nhập gần nhất |

#### 3. Branches (Chi nhánh nhà hàng)
- **Mô tả:** Danh sách các cửa hàng/chi nhánh F&B trực thuộc chuỗi tại TP.HCM.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `BranchId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `BranchCode` | NVARCHAR(20) | No | UQ | | Mã chi nhánh (ví dụ: CN_Q1, CN_Q3) |
| `BranchName` | NVARCHAR(100) | No | | | Tên chi nhánh |
| `Address` | NVARCHAR(255) | No | | | Địa chỉ cụ thể |
| `City` | NVARCHAR(50) | No | | N'Hồ Chí Minh' | Thành phố |
| `Phone` | NVARCHAR(20) | No | | | Số điện thoại hotline chi nhánh |
| `Latitude` | DECIMAL(9,6) | No | | | Tọa độ vĩ độ GPS |
| `Longitude` | DECIMAL(9,6) | No | | | Tọa độ kinh độ GPS |
| `OpenTime` | TIME(0) | No | | | Giờ mở cửa đón khách |
| `CloseTime` | TIME(0) | No | | | Giờ đóng cửa |
| `IsActive` | BIT | No | | 1 | Trạng thái hoạt động của chi nhánh |
| `ManagerUserId` | INT | Yes | FK -> Users(UserId) | NULL | Quản lý phụ trách chi nhánh |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm thiết lập chi nhánh |

#### 4. Employees (Hồ sơ nhân viên)
- **Mô tả:** Mở rộng thông tin việc làm cho các tài khoản nội bộ (Admin, Quản lý, Phục vụ, Shipper).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `EmployeeId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `UserId` | INT | No | FK -> Users(UserId), UQ | | Khóa ngoại 1-1 với Users |
| `BranchId` | INT | Yes | FK -> Branches(BranchId) | NULL | Chi nhánh làm việc (NULL đối với Admin) |
| `Position` | NVARCHAR(50) | No | | | Chức danh công việc |
| `HireDate` | DATE | No | | | Ngày vào làm chính thức |
| `IsActive` | BIT | No | | 1 | Trạng thái đang công tác |

#### 5. CustomerAddresses (Sổ địa chỉ của khách hàng)
- **Mô tả:** Lưu trữ nhiều địa chỉ giao nhận của khách (Nhà riêng, Cơ quan...).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `AddressId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `UserId` | INT | No | FK -> Users(UserId) | | Khách hàng sở hữu |
| `Label` | NVARCHAR(50) | No | | | Nhãn địa chỉ (Nhà riêng, Công ty...) |
| `RecipientName` | NVARCHAR(100) | No | | | Họ tên người nhận tại địa chỉ này |
| `Phone` | NVARCHAR(20) | No | | | Số điện thoại người nhận |
| `AddressLine` | NVARCHAR(255) | No | | | Địa chỉ đường/phường/quận chi tiết |
| `Latitude` | DECIMAL(9,6) | Yes | | NULL | Tọa độ vĩ độ hỗ trợ tính phí giao hàng |
| `Longitude` | DECIMAL(9,6) | Yes | | NULL | Tọa độ kinh độ hỗ trợ tính phí giao hàng |
| `IsDefault` | BIT | No | | 0 | Đánh dấu địa chỉ giao hàng mặc định |

#### 6. CustomerPreferences (Khẩu vị & sở thích khách hàng)
- **Mô tả:** Lưu cấu hình sở thích ăn uống của khách làm đầu vào trực tiếp cho Trợ lý AI.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `UserId` | INT | No | PK, FK -> Users(UserId) | | Khóa chính đồng thời là khóa ngoại Users |
| `IsVegetarian` | BIT | No | | 0 | Khách ăn chay trường hay không |
| `MaxSpicyLevel` | TINYINT | No | CK (0..3) | 3 | Mức độ ăn cay tối đa chấp nhận được |
| `Notes` | NVARCHAR(500) | Yes | | NULL | Ghi chú đặc biệt (dị ứng, kiêng bột ngọt...) |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm cập nhật sở thích |

---

### NHÓM B: THỰC ĐƠN

#### 7. Categories (Danh mục món ăn)
- **Mô tả:** Phân loại nhóm món (Cơm, Bún/Phở, Cà phê, Trà sữa...).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `CategoryId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `CategoryName` | NVARCHAR(100) | No | UQ | | Tên nhóm món |
| `Description` | NVARCHAR(500) | Yes | | NULL | Mô tả nhóm món |
| `DisplayOrder` | INT | No | | 0 | Thứ tự sắp xếp trên giao diện App |
| `IsActive` | BIT | No | | 1 | Trạng thái hiển thị danh mục |

#### 8. MenuItems (Món ăn / Đồ uống)
- **Mô tả:** Danh sách các món ăn thức uống do toàn chuỗi F&B phục vụ.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `ItemId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `CategoryId` | INT | No | FK -> Categories(CategoryId) | | Nhóm món trực thuộc |
| `ItemName` | NVARCHAR(150) | No | | | Tên món ăn |
| `Description` | NVARCHAR(500) | Yes | | NULL | Mô tả thành phần, hương vị món |
| `ImageUrl` | NVARCHAR(500) | Yes | | NULL | URL ảnh món |
| `BasePrice` | DECIMAL(18,0) | No | CK (>= 0) | | Giá niêm yết chuẩn toàn chuỗi (VND) |
| `Calories` | INT | Yes | CK (Calories IS NULL OR >= 0) | NULL | Năng lượng ước tính (kCal) phục vụ AI |
| `SpicyLevel` | TINYINT | No | CK (0..3) | 0 | Độ cay của món (0: Không cay .. 3: Rất cay) |
| `IsVegetarian` | BIT | No | | 0 | Đánh dấu món thuần chay |
| `PrepTimeMinutes` | INT | No | CK (>= 0) | 15 | Thời gian bếp chuẩn bị trung bình (phút) |
| `IsActive` | BIT | No | | 1 | Trạng thái kinh doanh món |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm tạo món |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm sửa đổi món |

#### 9. Tags (Thẻ đặc trưng món)
- **Mô tả:** Các từ khóa mô tả ngữ cảnh dùng món (Ăn sáng, Món nước, Giải nhiệt, Healthy...).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `TagId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `TagName` | NVARCHAR(50) | No | UQ | | Tên thẻ đặc trưng |

#### 10. MenuItemTags (Liên kết Món - Thẻ)
- **Mô tả:** Bảng quan hệ N-N giữa món ăn và thẻ đặc trưng.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `ItemId` | INT | No | PK, FK -> MenuItems(ItemId) ON DELETE CASCADE | | Mã món ăn |
| `TagId` | INT | No | PK, FK -> Tags(TagId) ON DELETE CASCADE | | Mã thẻ |

#### 11. BranchMenuItems (Thực đơn chi nhánh)
- **Mô tả:** Quản lý tính sẵn có (hết món/còn món) và giá bán tùy biến theo chi nhánh.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `BranchId` | INT | No | PK, FK -> Branches(BranchId) | | Chi nhánh áp dụng |
| `ItemId` | INT | No | PK, FK -> MenuItems(ItemId) | | Món áp dụng |
| `IsAvailable` | BIT | No | | 1 | Chi nhánh hiện còn phục vụ món này không |
| `PriceOverride` | DECIMAL(18,0) | Yes | CK (IS NULL OR >= 0) | NULL | Giá bán riêng tại chi nhánh nếu có (VND) |

---

### NHÓM C: NGUYÊN LIỆU & TỒN KHO

#### 12. Ingredients (Nguyên liệu thô)
- **Mô tả:** Danh mục các nguyên liệu chế biến và định lượng.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `IngredientId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `IngredientName` | NVARCHAR(100) | No | UQ | | Tên nguyên liệu |
| `Unit` | NVARCHAR(20) | No | | | Đơn vị tính (kg, lít, gói, quả, miếng...) |
| `IsActive` | BIT | No | | 1 | Trạng thái sử dụng |

#### 13. MenuItemIngredients (Công thức món ăn / BOM)
- **Mô tả:** Định lượng nguyên vật liệu cần dùng cho 1 phần ăn tiêu chuẩn.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `ItemId` | INT | No | PK, FK -> MenuItems(ItemId) | | Món ăn |
| `IngredientId` | INT | No | PK, FK -> Ingredients(IngredientId) | | Nguyên liệu |
| `QuantityPerServing` | DECIMAL(12,3) | No | CK (> 0) | | Định lượng cho 1 phần phục vụ |

#### 14. BranchInventory (Tồn kho chi nhánh)
- **Mô tả:** Số lượng tồn kho thực tế của từng nguyên liệu tại mỗi chi nhánh và ngưỡng cảnh báo nhập hàng.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `BranchId` | INT | No | PK, FK -> Branches(BranchId) | | Chi nhánh lưu kho |
| `IngredientId` | INT | No | PK, FK -> Ingredients(IngredientId) | | Nguyên liệu lưu kho |
| `QuantityOnHand` | DECIMAL(14,3) | No | CK (>= 0) | 0 | Số lượng tồn kho thực tế khả dụng |
| `MinThreshold` | DECIMAL(14,3) | No | CK (>= 0) | 0 | Ngưỡng tồn kho tối thiểu cần cảnh báo |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm cập nhật số lượng tồn |

#### 15. InventoryTransactions (Lịch sử biến động kho)
- **Mô tả:** Nhật ký xuất - nhập - điều chỉnh - trừ kho theo đơn hàng.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `TransactionId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `BranchId` | INT | No | FK -> Branches(BranchId) | | Chi nhánh phát sinh biến động |
| `IngredientId` | INT | No | FK -> Ingredients(IngredientId) | | Nguyên liệu biến động |
| `TransactionType` | NVARCHAR(20) | No | CK (IN, OUT, ADJUST, ORDER_USE) | | Loại giao dịch kho |
| `Quantity` | DECIMAL(14,3) | No | CK (<> 0) | | Số lượng biến động (+ tăng, - giảm) |
| `Note` | NVARCHAR(255) | Yes | | NULL | Diễn giải lý do biến động |
| `OrderId` | INT | Yes | FK -> Orders(OrderId) | NULL | Mã đơn hàng (nếu là giao dịch ORDER_USE) |
| `CreatedBy` | INT | No | FK -> Users(UserId) | | Nhân sự thực hiện/ghi nhận |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm biến động kho |

---

### NHÓM D: ĐẶT MÓN & GIAO HÀNG

#### 16. Carts (Giỏ hàng người dùng)
- **Mô tả:** Giỏ hàng tạm thời của khách hàng trên Web/App. Mỗi khách có tối đa 1 giỏ active.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `CartId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `UserId` | INT | No | FK -> Users(UserId), UQ | | Khách hàng sở hữu giỏ |
| `BranchId` | INT | Yes | FK -> Branches(BranchId) | NULL | Chi nhánh đang chọn mua |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm sửa đổi giỏ hàng |

#### 17. CartItems (Chi tiết giỏ hàng)
- **Mô tả:** Các món hàng và số lượng đang nằm trong giỏ.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `CartItemId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `CartId` | INT | No | FK -> Carts(CartId) ON DELETE CASCADE | | Thuộc giỏ hàng nào |
| `ItemId` | INT | No | FK -> MenuItems(ItemId) | | Món được chọn |
| `Quantity` | INT | No | CK (> 0) | | Số lượng đặt |
| `Note` | NVARCHAR(255) | Yes | | NULL | Ghi chú riêng cho món trong giỏ |

#### 18. Orders (Đơn hàng)
- **Mô tả:** Lưu trữ thông tin đơn đặt hàng, địa chỉ giao, thanh toán và trạng thái xử lý.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `OrderId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `OrderCode` | NVARCHAR(30) | No | UQ | | Mã đơn hiển thị (FB20261124-0001) |
| `CustomerId` | INT | No | FK -> Users(UserId) | | Khách hàng đặt mua |
| `BranchId` | INT | No | FK -> Branches(BranchId) | | Chi nhánh tiếp nhận và thực hiện đơn |
| `OrderType` | NVARCHAR(20) | No | CK (DELIVERY, PICKUP) | | Hình thức đơn (Giao tận nơi hoặc Tự lấy) |
| `Status` | NVARCHAR(30) | No | CK (AWAITING_PAYMENT, PENDING, CONFIRMED, PREPARING, READY, DELIVERING, COMPLETED, CANCELLED) | | Trạng thái tiến trình thực hiện đơn |
| `PaymentMethod` | NVARCHAR(20) | No | CK (COD, VNPAY, MOMO) | | Phương thức thanh toán lựa chọn |
| `PaymentStatus` | NVARCHAR(20) | No | CK (UNPAID, PENDING, PAID, FAILED, REFUNDED) | | Tóm tắt trạng thái thanh toán |
| `Subtotal` | DECIMAL(18,0) | No | CK (>= 0) | | Tổng tiền các món ăn (VND) |
| `DeliveryFee` | DECIMAL(18,0) | No | CK (>= 0) | 0 | Phí giao hàng (VND) |
| `DiscountAmount` | DECIMAL(18,0) | No | CK (>= 0) | 0 | Số tiền giảm giá voucher (VND) |
| `TotalAmount` | DECIMAL(18,0) | No | PERSISTED COMPUTED | | Thành tiền thanh toán (= Subtotal + Fee - Disc) |
| `RecipientName` | NVARCHAR(100) | No | | | Tên người nhận hàng |
| `RecipientPhone` | NVARCHAR(20) | No | | | Số điện thoại nhận hàng |
| `DeliveryAddress` | NVARCHAR(255) | Yes | CK: NOT NULL nếu DELIVERY | NULL | Địa chỉ giao hàng tận nơi |
| `DeliveryLatitude` | DECIMAL(9,6) | Yes | | NULL | Tọa độ GPS giao hàng |
| `DeliveryLongitude`| DECIMAL(9,6) | Yes | | NULL | Tọa độ GPS giao hàng |
| `Note` | NVARCHAR(500) | Yes | | NULL | Ghi chú đơn của khách |
| `CancelReason` | NVARCHAR(255) | Yes | | NULL | Lý do hủy đơn (nếu có) |
| `HandledBy` | INT | Yes | FK -> Users(UserId) | NULL | Thu ngân/nhân viên duyệt đơn |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm tạo đơn |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm cập nhật đơn |
| `PaidAt` | DATETIME2(0) | Yes | | NULL | Thời điểm đơn được xác nhận thanh toán |
| `CompletedAt` | DATETIME2(0) | Yes | | NULL | Thời điểm đơn hoàn tất giao thành công |

#### 19. OrderItems (Chi tiết món trong đơn hàng)
- **Mô tả:** Snapshot giá và số lượng từng món ăn khi đặt hàng (độc lập với thay đổi giá menu sau này).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `OrderItemId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `OrderId` | INT | No | FK -> Orders(OrderId) | | Mã đơn hàng trực thuộc |
| `ItemId` | INT | No | FK -> MenuItems(ItemId) | | Mã món ăn |
| `ItemName` | NVARCHAR(150) | No | | | Tên món lưu vết tại thời điểm đặt |
| `UnitPrice` | DECIMAL(18,0) | No | CK (>= 0) | | Đơn giá thực tế tại thời điểm mua (VND) |
| `Quantity` | INT | No | CK (> 0) | | Số lượng phần ăn |
| `LineTotal` | DECIMAL(18,0) | No | PERSISTED COMPUTED | | Thành tiền dòng (= UnitPrice * Quantity) |
| `Note` | NVARCHAR(255) | Yes | | NULL | Yêu cầu riêng cho món (ít đá, không cay...) |

#### 20. OrderStatusHistory (Nhật ký hành trình đơn hàng)
- **Mô tả:** Ghi vết thời gian và người thay đổi trạng thái của đơn phục vụ tra soát.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `HistoryId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `OrderId` | INT | No | FK -> Orders(OrderId) | | Đơn hàng được cập nhật |
| `Status` | NVARCHAR(30) | No | CK (các trạng thái Orders) | | Trạng thái mới chuyển sang |
| `ChangedBy` | INT | Yes | FK -> Users(UserId) | NULL | Người thực hiện cập nhật |
| `Note` | NVARCHAR(255) | Yes | | NULL | Diễn giải lý do cập nhật |
| `ChangedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm chuyển trạng thái |

#### 21. Deliveries (Thông tin phân công & Giao hàng)
- **Mô tả:** Quản lý giao vận của Shipper cho các đơn hàng `DELIVERY`.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `DeliveryId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `OrderId` | INT | No | FK -> Orders(OrderId), UQ | | Mỗi đơn có duy nhất 1 bản ghi giao hàng |
| `ShipperId` | INT | No | FK -> Users(UserId) | | Nhân viên giao hàng phụ trách |
| `AssignedBy` | INT | No | FK -> Users(UserId) | | Quản lý/Thu ngân điều phối |
| `DeliveryStatus` | NVARCHAR(30) | No | CK (ASSIGNED, PICKED_UP, DELIVERING, DELIVERED, FAILED) | | Tiến độ giao hàng |
| `AssignedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm bàn giao đơn cho shipper |
| `PickedUpAt` | DATETIME2(0) | Yes | | NULL | Thời điểm shipper rời quán đi giao |
| `DeliveredAt` | DATETIME2(0) | Yes | | NULL | Thời điểm giao tận tay khách |
| `CurrentLatitude` | DECIMAL(9,6)| Yes | | NULL | Tọa độ GPS shipper gần nhất |
| `CurrentLongitude`| DECIMAL(9,6)| Yes | | NULL | Tọa độ GPS shipper gần nhất |
| `LocationUpdatedAt`| DATETIME2(0)| Yes | | NULL | Thời điểm cập nhật GPS |
| `FailureReason` | NVARCHAR(255)| Yes | | NULL | Lý do giao hàng bất thành nếu có |

---

### NHÓM E: THANH TOÁN

#### 22. Payments (Giao dịch thanh toán)
- **Mô tả:** Bản ghi giao dịch thanh toán chi tiết cho đơn hàng. Hỗ trợ nhiều lần thử lại trên cùng 1 đơn.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `PaymentId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `OrderId` | INT | No | FK -> Orders(OrderId) | | Đơn hàng thanh toán |
| `Provider` | NVARCHAR(20) | No | CK (COD, VNPAY, MOMO) | | Đơn vị/cổng cung cấp thanh toán |
| `Amount` | DECIMAL(18,0) | No | CK (> 0) | | Số tiền giao dịch theo đồng VND thực tế |
| `Status` | NVARCHAR(30) | No | CK (INITIATED, PENDING, SUCCESS, FAILED, CANCELLED, EXPIRED, REFUNDED) | | Trạng thái giao dịch cổng |
| `TxnRef` | NVARCHAR(64) | No | UQ | | Mã tham chiếu gửi cổng (vnp_TxnRef, MoMo orderId, COD: OrderCode) |
| `RequestId` | NVARCHAR(64) | Yes | | NULL | Mã định danh requestId của cổng MoMo |
| `ProviderTransactionNo` | NVARCHAR(64) | Yes | Filtered UQ (WHERE NOT NULL) | NULL | Mã giao dịch phía cổng (vnp_TransactionNo / MoMo transId) |
| `ResponseCode` | NVARCHAR(20) | Yes | | NULL | Mã phản hồi kết quả (vnp_ResponseCode / MoMo resultCode) |
| `ResponseMessage`| NVARCHAR(500)| Yes | | NULL | Thông điệp kết quả bằng chữ từ cổng |
| `BankCode` | NVARCHAR(30) | Yes | | NULL | Mã ngân hàng / kênh (NCB, MOMO, CASH...) |
| `PaymentChannel` | NVARCHAR(50) | Yes | | NULL | Loại kênh: DIRECT (tiền mặt), GATEWAY (cổng trực tuyến) |
| `PaymentUrl` | NVARCHAR(2000)| Yes | | NULL | URL thanh toán tạo ra để redirect khách |
| `ExpiresAt` | DATETIME2(0) | Yes | | NULL | Thời điểm hết hiệu lực của link thanh toán |
| `PaidAt` | DATETIME2(0) | Yes | | NULL | Thời điểm cổng thanh toán xác nhận đã thu tiền |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm khởi tạo giao dịch |
| `UpdatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm cập nhật trạng thái |

#### 23. PaymentCallbackLogs (Nhật ký gói tin Callback từ cổng)
- **Mô tả:** Lưu trữ thô các gói tin Return URL và Webhook/IPN phục vụ đối soát, kiểm tra chữ ký và chống gian lận.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `LogId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `PaymentId` | INT | Yes | FK -> Payments(PaymentId) | NULL | Giao dịch đối chiếu (NULL nếu gói tin không khớp đơn nào) |
| `Provider` | NVARCHAR(20) | No | CK (VNPAY, MOMO) | | Cổng thanh toán gửi callback |
| `CallbackType` | NVARCHAR(20) | No | CK (RETURN, IPN) | | Kênh nhận: RETURN (trình duyệt redirect), IPN (Server-to-Server) |
| `RawPayload` | NVARCHAR(MAX) | No | | | Toàn bộ chuỗi QueryString hoặc JSON Payload gốc |
| `SignatureValid` | BIT | Yes | | NULL | Kết quả thẩm tra chữ ký số (1: Hợp lệ, 0: Bị làm giả/sai mã hash) |
| `ReceivedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm máy chủ backend nhận bản tin |
| `ProcessedAt` | DATETIME2(0) | Yes | | NULL | Thời điểm xử lý xong bản tin |
| `ProcessResult` | NVARCHAR(200)| Yes | | NULL | Kết quả phân tích (SUCCESS, REJECTED, DUPLICATE...) |

---

### NHÓM F: TRỢ LÝ AI

#### 24. ChatSessions (Phiên hội thoại với Trợ lý AI)
- **Mô tả:** Quản lý các phiên tương tác trao đổi giữa khách hàng và chatbot tư vấn chọn món.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `SessionId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `UserId` | INT | No | FK -> Users(UserId) | | Khách hàng tham gia hội thoại |
| `StartedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm bắt đầu trò chuyện |
| `EndedAt` | DATETIME2(0) | Yes | | NULL | Thời điểm kết thúc phiên hội thoại |

#### 25. ChatMessages (Chi tiết tin nhắn trong phiên)
- **Mô tả:** Toàn bộ lịch sử trao đổi qua lại giữa khách và Trợ lý AI.

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `MessageId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `SessionId` | INT | No | FK -> ChatSessions(SessionId) | | Thuộc phiên hội thoại nào |
| `SenderType` | NVARCHAR(20) | No | CK (USER, ASSISTANT) | | Người gửi: Khách hàng (USER) hoặc Bot (ASSISTANT) |
| `Content` | NVARCHAR(MAX) | No | | | Nội dung văn bản câu hỏi / tư vấn món |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm gửi tin |

#### 26. Recommendations (Lịch sử gợi ý món ăn thông minh)
- **Mô tả:** Lưu trữ các đề xuất món ăn do AI tính toán, phục vụ theo dõi tỉ lệ tương tác (Click-through Rate / Conversion Rate).

| Tên cột | Kiểu dữ liệu | Null | Khóa / Ràng buộc | Mặc định | Ý nghĩa nghiệp vụ |
|---|---|---|---|---|---|
| `RecommendationId` | INT | No | PK, IDENTITY(1,1) | | Khóa chính tự tăng |
| `UserId` | INT | No | FK -> Users(UserId) | | Khách hàng nhận gợi ý |
| `ItemId` | INT | No | FK -> MenuItems(ItemId) | | Món ăn được đề xuất |
| `SessionId` | INT | Yes | FK -> ChatSessions(SessionId) | NULL | Phiên chat phát sinh gợi ý (nếu có) |
| `Source` | NVARCHAR(20) | No | CK (HISTORY, CHAT, POPULAR) | | Nguồn sinh gợi ý (Lịch sử đặt, Đoạn chat, Món thịnh hành) |
| `Score` | DECIMAL(5,4) | Yes | CK (IS NULL OR (0 <= Score <= 1)) | NULL | Điểm số tương đồng/độ tự tin của thuật toán (0.0000 - 1.0000) |
| `Reason` | NVARCHAR(500) | Yes | | NULL | Diễn giải lý do đề xuất hiển thị cho khách |
| `WasClicked` | BIT | No | | 0 | Khách có bấm vào xem món không (CTR) |
| `WasOrdered` | BIT | No | | 0 | Khách có chọn đặt món này vào đơn không |
| `CreatedAt` | DATETIME2(0) | No | | SYSDATETIME() | Thời điểm thuật toán sinh gợi ý |
