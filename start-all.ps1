# =====================================================================
# Script khởi chạy đồng thời Backend và Frontend cho dự án F&B Chain
# =====================================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   F&B CHAIN SYSTEM - KHỞI CHẠY BACKEND & FRONTEND        " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Khởi động Backend (Port 3000)
Write-Host "`n[1/2] Đang khởi động Backend API tại http://localhost:3000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; npm run dev"

# 2. Khởi động Frontend (Port 5173)
Write-Host "[2/2] Đang khởi động Frontend Vite tại http://localhost:5173..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"

Write-Host "`nĐã kích hoạt 2 tiến trình thành công!" -ForegroundColor Green
Write-Host "----------------------------------------------------------" -ForegroundColor Gray
Write-Host "ĐỊA CHỈ TRUY CẬP HỆ THỐNG:" -ForegroundColor Yellow
Write-Host "  👉 Trên Trình duyệt Máy tính (PC):  http://localhost:5173" -ForegroundColor White
Write-Host "  👉 Trong Android Emulator (Chrome): http://10.0.2.2:5173" -ForegroundColor Cyan
Write-Host "  👉 Kiểm tra Backend API Health:     http://localhost:3000/api/health" -ForegroundColor White
Write-Host "----------------------------------------------------------" -ForegroundColor Gray
Write-Host "TÀI KHOẢN ĐĂNG NHẬP NHANH (Mật khẩu mặc định: Fnb@2026):" -ForegroundColor Yellow
Write-Host "  - 👑 Admin:           admin@fnb.local" -ForegroundColor White
Write-Host "  - 🏬 Quản lý CN1:     manager.cn1@fnb.local" -ForegroundColor White
Write-Host "  - 🍳 Nhân viên bếp:   staff1.cn1@fnb.local" -ForegroundColor White
Write-Host "  - 🛵 Tài xế Shipper:  shipper1@fnb.local" -ForegroundColor White
Write-Host "  - 🛍️ Khách hàng:      customer1@fnb.local" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Cyan
