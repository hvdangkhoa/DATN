# =====================================================================
# Script kiểm tra tích hợp Giai đoạn 4: Trợ lý AI và Gợi ý món ăn
# =====================================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "     KIỂM THỬ TÍCH HỢP TRỢ LÝ AI (GIAI ĐOẠN 4)           " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Kiểm thử Backend AI Endpoints
Write-Host "`n[1/2] Kiểm thử AI Service & Rule-based Engine tại Backend..." -ForegroundColor Green
Set-Location "$PSScriptRoot\backend"
node test-ai.js
if ($LASTEXITCODE -ne 0) {
    Write-Error "Kiểm thử Backend AI thất bại!"
    exit 1
}

# 2. Kiểm thử Build Frontend Production
Write-Host "`n[2/2] Kiểm thử Build Frontend với AI Chat Drawer & Recommendations..." -ForegroundColor Green
Set-Location "$PSScriptRoot\frontend"
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "Build Frontend thất bại!"
    exit 1
}

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "   GIAI ĐOẠN 4 HOÀN TẤT THÀNH CÔNG VỚI CHẤT LƯỢNG CAO!   " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
