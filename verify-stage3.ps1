# =====================================================================
# Script kiểm tra tích hợp Backend + Frontend Proxy (Giai đoạn 3)
# =====================================================================

Write-Host "Kiểm tra build production của Frontend..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\frontend"
$buildResult = npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "Build thất bại!"
    exit 1
}
Write-Host "Build frontend thành công!" -ForegroundColor Green

Write-Host "`nKiểm tra khởi động Backend & kết nối CSDL..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\backend"
$backendJob = Start-Job -ScriptBlock {
    param($dir)
    Set-Location $dir
    node src/server.js
} -ArgumentList (Get-Location).Path

Start-Sleep -Seconds 3

try {
    $res = Invoke-RestMethod -Uri "http://localhost:3000/api/health" -Method Get -TimeoutSec 5
    Write-Host "Backend API Health: $($res.data.database) - Trạng thái: $($res.data.status)" -ForegroundColor Green
} catch {
    Write-Error "Không thể kết nối Backend API: $_"
} finally {
    Stop-Job $backendJob -ErrorAction SilentlyContinue
    Remove-Job $backendJob -ErrorAction SilentlyContinue
}

Write-Host "`nKiểm tra hoàn tất thành công!" -ForegroundColor Green
