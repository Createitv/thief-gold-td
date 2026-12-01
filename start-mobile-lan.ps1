<#
.SYNOPSIS
  Launch 《小偷偷金TD》 LAN Mobile Preview Server (Zero C-Drive Footprint)
.DESCRIPTION
  Detects the PC's LAN Wi-Fi IPv4 address, pins TEMP/TMP to D:\thief-gold-td\.tmp,
  prints the exact iPhone Safari URL ("添加到主屏幕"), and starts Vite production preview on port 5188.
#>

$ErrorActionPreference = "Stop"

$ProjectRoot = $PSScriptRoot
if (-not $ProjectRoot) { $ProjectRoot = "D:\thief-gold-td" }
Set-Location $ProjectRoot

# Enforce Zero C-Drive Footprint
$TmpDir = Join-Path $ProjectRoot ".tmp"
New-Item -ItemType Directory -Force -Path $TmpDir | Out-Null
$env:TEMP = $TmpDir
$env:TMP = $TmpDir

$Port = 5188

# Detect LAN Wi-Fi IPv4 address (prefer Wi-Fi/WLAN adapter, fallback to any active private IPv4)
function Get-LanIPv4 {
    try {
        $candidates = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
            Where-Object {
                $_.IPAddress -notlike "127.*" -and
                $_.IPAddress -notlike "169.254.*" -and
                $_.PrefixOrigin -ne "WellKnown" -and
                $_.InterfaceAlias -notmatch "vEthernet|WSL|Loopback|Virtual|VMware|Hyper-V|Tailscale|ZeroTier"
            }

        $wifi = $candidates | Where-Object { $_.InterfaceAlias -match "Wi-Fi|WLAN|Wireless|无线" } | Select-Object -First 1
        if ($wifi) { return $wifi.IPAddress }

        $privateNet = $candidates | Where-Object {
            $_.IPAddress -match "^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)"
        } | Select-Object -First 1
        if ($privateNet) { return $privateNet.IPAddress }

        $any = $candidates | Select-Object -First 1
        if ($any) { return $any.IPAddress }
    } catch {
        # fallback below
    }
    return "127.0.0.1"
}

$LanIp = Get-LanIPv4
$MobileUrl = "http://${LanIp}:${Port}"

# Build production bundle automatically if dist/index.html is missing
if (-not (Test-Path (Join-Path $ProjectRoot "dist\index.html"))) {
    Write-Host "[Build] dist/index.html not found, running pnpm build..." -ForegroundColor Yellow
    pnpm build
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "  《小偷偷金TD》 iOS / 手机局域网预览服务器 (Zero C-Drive)" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "  本机预览地址 (Local):   http://127.0.0.1:${Port}" -ForegroundColor Cyan
Write-Host "  手机访问地址 (iPhone):  $MobileUrl" -ForegroundColor Green
Write-Host "  临时目录锁定 (TEMP):    $TmpDir" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  [iPhone Safari 全屏安装步骤]" -ForegroundColor Yellow
Write-Host "  1. 确保 iPhone 与本机连接在同一个 Wi-Fi 局域网"
Write-Host "  2. 用 iPhone Safari 打开: $MobileUrl"
Write-Host "  3. 点击底部 [分享] 图标 -> 选择 [添加到主屏幕] -> 点击 [添加]"
Write-Host "  4. 从桌面图标启动即可享受全屏、无地址栏、暗黑魔幻图标体验！"
Write-Host ""
Write-Host "  (提示: 若手机无法访问，请在 Windows 防火墙允许 Node.js / 端口 ${Port} 入站)" -ForegroundColor DarkGray
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""

pnpm preview --host 0.0.0.0 --port $Port
