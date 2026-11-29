# F&B CHAIN BACKEND RESTFUL API

Hệ thống Backend RESTful API phục vụ đồ án: **"Xây dựng hệ thống quản lý chuỗi cửa hàng F&B kết hợp ứng dụng giao hàng và trợ lý AI gợi ý món ăn"**.

---

## 1. CÔNG NGHỆ SỬ DỤNG
- **Ngôn ngữ & Nền tảng:** Node.js (v20+)
- **Framework:** Express.js
- **Hệ quản trị CSDL:** Microsoft SQL Server 2019+ / Express Edition
- **Thư viện kết nối CSDL:** `mssql` (Node MSSQL / Tedious driver)
- **Bảo mật & Tiện ích:** `helmet`, `cors`, `dotenv`, `morgan`

---

## 2. CẤU TRÚC THƯ MỤC
```text
backend/
├── .env                  # File cấu hình biến môi trường (Database, Port, Gateway)
├── .env.example          # File mẫu các biến môi trường
├── package.json          # Quản lý thư viện và scripts
├── test-db.js            # Kịch bản kiểm tra kết nối CSDL độc lập
├── src/
│   ├── app.js            # Cấu hình Express app, middlewares, routes
│   ├── server.js         # Entry point khởi động server và kết nối DB
│   ├── config/
│   │   └── database.js   # Module Connection Pool SQL Server
│   ├── controllers/
│   │   ├── health.controller.js  # Kiểm tra tình trạng server & DB
│   │   ├── branch.controller.js  # Lấy danh sách chi nhánh
│   │   └── menu.controller.js    # Lấy danh mục, thực đơn theo chi nhánh
│   ├── middlewares/
│   │   └── errorHandler.js       # Middleware bắt lỗi tập trung
│   └── routes/
│       ├── index.js              # Router tổng hợp
│       ├── health.routes.js      # /api/health
│       ├── branch.routes.js      # /api/branches
│       └── menu.routes.js        # /api/menu
└── README.md
```

---

## 3. HƯỚNG DẪN KHỞI CHẠY

### Bước 1: Cài đặt thư viện (nếu clone về máy mới)
```powershell
cd backend
npm install
```

### Bước 2: Kiểm tra kết nối CSDL
Chạy lệnh kiểm thử kết nối trực tiếp từ Node.js vào SQL Server:
```powershell
npm run test-db
```

### Bước 3: Khởi động máy chủ Backend
- Chế độ phát triển (tự reload khi sửa code):
```powershell
npm run dev
```
- Chế độ thông thường:
```powershell
npm start
```

---

## 4. DANH SÁCH ENDPOINTS CƠ BẢN ĐÃ CẤU HÌNH

| Phương thức | Đường dẫn API | Mô tả |
|---|---|---|
| `GET` | `/` | Thông điệp chào mừng và liên kết hệ thống |
| `GET` | `/api/health` | Kiểm tra tình trạng máy chủ & kết nối SQL Server |
| `GET` | `/api/branches` | Lấy danh sách 3 chi nhánh đang hoạt động |
| `GET` | `/api/branches/:id` | Lấy thông tin chi tiết một chi nhánh |
| `GET` | `/api/menu/categories` | Lấy 6 danh mục món ăn |
| `GET` | `/api/menu/items?branchId=1` | Lấy thực đơn và giá bán hiệu lực theo chi nhánh |
| `GET` | `/api/menu/popular` | Lấy Top món ăn bán chạy nhất hệ thống |
