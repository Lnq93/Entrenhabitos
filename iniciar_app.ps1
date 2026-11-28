# Script de Arranque Rapido — Entrenhabitos MVP (Backend Supabase + Frontend React PWA)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Iniciando Entrenhabitos Backend (Supabase) + Frontend Adaptativo (PC + Celular Wi-Fi)..." -ForegroundColor Green

$backendJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; node src/server.js" -PassThru
Start-Sleep -Seconds 2
$frontendJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm.cmd run dev -- --host 0.0.0.0 --port 5173" -PassThru

$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -match '^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)' -and $_.InterfaceAlias -notmatch 'vEthernet|WSL|Loopback' } |
  Select-Object -First 1 -ExpandProperty IPAddress)

Write-Host ""
Write-Host "PC (Escritorio):  http://localhost:5173" -ForegroundColor Cyan
if ($lanIp) {
  Write-Host "Celular (Wi-Fi):  http://${lanIp}:5173" -ForegroundColor Yellow
}
Write-Host "API Backend:      http://localhost:4000/api/health" -ForegroundColor DarkGray
Write-Host "PIDs iniciados -> Backend: $($backendJob.Id) | Frontend: $($frontendJob.Id)" -ForegroundColor DarkGray
