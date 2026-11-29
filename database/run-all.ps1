<#
.SYNOPSIS
    Tự động hóa thực thi toàn bộ quy trình thiết lập cơ sở dữ liệu FnbChainDB.
.DESCRIPTION
    Chạy lần lượt các script SQL từ 01 đến 06 bằng sqlcmd với cờ -b -I -C.
    Dừng ngay lập tức nếu bất kỳ bước nào gặp lỗi và in bảng tổng kết cuối cùng.
.PARAMETER Server
    Địa chỉ máy chủ SQL Server. Mặc định: "localhost,14333".
.PARAMETER SqlUser
    Tên đăng nhập quản trị (khi dùng SQL Server Authentication, ví dụ: sa).
.PARAMETER SqlPassword
    Mật khẩu quản trị.
.PARAMETER UseWindowsAuth
    Sử dụng xác thực Windows Authentication thay vì SQL Authentication.
.PARAMETER AppPassword
    Mật khẩu khởi tạo cho tài khoản ứng dụng backend fnb_app. Mặc định: "AppSecret@2026".
.EXAMPLE
    .\run-all.ps1 -UseWindowsAuth -Server "localhost"
.EXAMPLE
    .\run-all.ps1 -Server "localhost,14333" -SqlUser "sa" -SqlPassword "YourStrongPassword!"
#>

[CmdletBinding()]
param(
    [string]$Server = "localhost,14333",
    [string]$SqlUser,
    [string]$SqlPassword,
    [switch]$UseWindowsAuth,
    [string]$AppPassword = "AppSecret@2026"
)

$ErrorActionPreference = "Stop"

# Xác định vị trí thư mục chứa script
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "   F&B CHAIN DATABASE DEPLOYMENT - AUTOMATED RUNNER (MS SQL SERVER)         " -ForegroundColor Cyan
Write-Host "============================================================================" -ForegroundColor Cyan
Write-Host "Server:          $Server" -ForegroundColor Yellow
$authText = if ($UseWindowsAuth.IsPresent) { "Windows Integrated Security (-E)" } else { "SQL Authentication (-U $SqlUser)" }
Write-Host "Authentication:  $authText" -ForegroundColor Yellow
Write-Host "App Password:    ******** (Truyền qua biến sqlcmd AppPassword)" -ForegroundColor Yellow
Write-Host "Thư mục scripts: $ScriptDir" -ForegroundColor Yellow
Write-Host "----------------------------------------------------------------------------" -ForegroundColor DarkGray

# Kiểm tra công cụ sqlcmd
$sqlcmdCmd = Get-Command "sqlcmd" -ErrorAction SilentlyContinue
if (-not $sqlcmdCmd) {
    # Kiểm tra đường dẫn cài đặt go-sqlcmd ở LocalAppData nếu chưa nạp vào PATH phiên hiện tại
    $localSqlcmd = "$env:LOCALAPPDATA\Programs\sqlcmd\sqlcmd.exe"
    if (Test-Path $localSqlcmd) {
        $sqlcmdPath = $localSqlcmd
    } else {
        Write-Error "Không tìm thấy công cụ sqlcmd trên hệ thống. Vui lòng cài đặt sqlcmd hoặc thêm vào biến môi trường PATH."
        exit 1
    }
} else {
    $sqlcmdPath = $sqlcmdCmd.Source
}

Write-Host "Công cụ sqlcmd: $sqlcmdPath" -ForegroundColor Green
Write-Host "----------------------------------------------------------------------------" -ForegroundColor DarkGray

# Chuẩn bị tham số xác thực cho sqlcmd
$baseArgs = @("-S", $Server, "-b", "-I", "-C")
if ($UseWindowsAuth.IsPresent) {
    $baseArgs += "-E"
} else {
    if ([string]::IsNullOrWhiteSpace($SqlUser)) {
        Write-Error "Bạn chưa chỉ định -SqlUser hoặc cờ -UseWindowsAuth."
        exit 1
    }
    $baseArgs += @("-U", $SqlUser, "-P", $SqlPassword)
}

# Danh sách 6 file script cần chạy tuần tự
$scripts = @(
    @{ Name = "01_create_database.sql";      Desc = "Tạo Database FnbChainDB & Collation" },
    @{ Name = "02_create_tables.sql";        Desc = "Tạo 26 Bảng dữ liệu & Ràng buộc" },
    @{ Name = "03_create_indexes_views.sql"; Desc = "Tạo Indexes hiệu năng & 7 Views" },
    @{ Name = "04_seed_data.sql";            Desc = "Nạp dữ liệu mẫu Deterministic" },
    @{ Name = "05_create_app_login.sql";     Desc = "Tạo Login/User fnb_app (Least Privilege)" },
    @{ Name = "06_verify.sql";               Desc = "Kiểm thử toàn vẹn & Chạy mẫu Views" }
)

$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$results = @()

foreach ($item in $scripts) {
    $fileName = $item.Name
    $filePath = Join-Path $ScriptDir $fileName
    $desc = $item.Desc

    if (-not (Test-Path $filePath)) {
        Write-Error "Không tìm thấy file: $filePath"
        exit 1
    }

    Write-Host "`n>>> Đang thực thi [$fileName]: $desc..." -ForegroundColor Magenta

    $cmdArgs = $baseArgs + @("-i", $filePath)
    if ($fileName -eq "05_create_app_login.sql") {
        $cmdArgs += @("-v", "AppPassword=$AppPassword")
    }

    $stepTimer = [System.Diagnostics.Stopwatch]::StartNew()
    
    # Thực thi sqlcmd
    & $sqlcmdPath $cmdArgs
    $exitCode = $LASTEXITCODE
    $stepTimer.Stop()

    if ($exitCode -ne 0) {
        Write-Host "`n[LỖI NGHIÊM TRỌNG] Script $fileName thất bại với mã lỗi $exitCode!" -ForegroundColor Red
        Write-Host "Tiến trình triển khai đã dừng lại để bảo vệ toàn vẹn dữ liệu." -ForegroundColor Red
        exit $exitCode
    }

    Write-Host "[HOÀN THÀNH] $fileName ($([math]::Round($stepTimer.Elapsed.TotalSeconds, 2))s)" -ForegroundColor Green
    $results += [PSCustomObject]@{
        Script = $fileName
        Status = "THÀNH CÔNG"
        Duration = "$([math]::Round($stepTimer.Elapsed.TotalSeconds, 2))s"
        Description = $desc
    }
}

$stopwatch.Stop()

Write-Host "`n============================================================================" -ForegroundColor Cyan
Write-Host "                      TỔNG KẾT TRIỂN KHAI CƠ SỞ DỮ LIỆU                     " -ForegroundColor Cyan
Write-Host "============================================================================" -ForegroundColor Cyan
$results | Format-Table -AutoSize
Write-Host "Tổng thời gian thực thi: $([math]::Round($stopwatch.Elapsed.TotalSeconds, 2)) giây" -ForegroundColor Green
Write-Host "Cơ sở dữ liệu FnbChainDB đã sẵn sàng kết nối cho backend API!" -ForegroundColor Green
Write-Host "============================================================================" -ForegroundColor Cyan
