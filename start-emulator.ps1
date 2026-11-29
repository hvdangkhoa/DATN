# =====================================================================
# Script khởi động Android Emulator (Pixel_9_2) cho đồ án F&B Chain
# =====================================================================

$emulatorPath = "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe"
if (-not (Test-Path $emulatorPath)) {
    Write-Error "Không tìm thấy Android Emulator tại: $emulatorPath"
    Write-Host "Vui lòng mở Android Studio và khởi chạy Device Manager." -ForegroundColor Yellow
    exit 1
}

$avdName = "Pixel_9_2"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   KHỞI ĐỘNG ANDROID EMULATOR: $avdName                   " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

Write-Host "Đang khởi động máy ảo Android trong tiến trình riêng..." -ForegroundColor Green
Start-Process -FilePath $emulatorPath -ArgumentList "-avd", $avdName

Write-Host "`nMáy ảo Android đang khởi động!" -ForegroundColor Green
Write-Host "----------------------------------------------------------" -ForegroundColor Gray
Write-Host "HƯỚNG DẪN TRUY CẬP TRÊN EMULATOR:" -ForegroundColor Yellow
Write-Host "1. Chờ máy ảo Android khởi động xong màn hình chính." -ForegroundColor White
Write-Host "2. Mở ứng dụng Chrome trong máy ảo." -ForegroundColor White
Write-Host "3. Truy cập địa chỉ: http://10.0.2.2:5173" -ForegroundColor Cyan
Write-Host "   (Lưu ý: 10.0.2.2 là địa chỉ loopback trỏ về máy tính host)" -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan
