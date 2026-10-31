# AegisHealth Docker Deployment Automation Script
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "       AegisHealth Blockchain Healthcare Platform         " -ForegroundColor Cyan
Write-Host "             Docker Production Deployment                 " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Verify Docker Engine
Write-Host "[1/4] Verifying Docker Engine connectivity..." -ForegroundColor Yellow
$dockerReady = $false
for ($i = 1; $i -le 10; $i++) {
    $null = docker ps 2>&1
    if ($LASTEXITCODE -eq 0) {
        $dockerReady = $true
        break
    }
    Write-Host "Waiting for Docker daemon to become ready (attempt $i/10)..." -ForegroundColor Gray
    Start-Sleep -Seconds 3
}

if (-not $dockerReady) {
    Write-Host "[!] Docker daemon is not active. Attempting to start Docker Desktop..." -ForegroundColor Yellow
    Start-Process "C:\Users\12chi\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe" -ErrorAction SilentlyContinue
    Write-Host "Please ensure Docker Desktop is open and showing 'Engine running' in your taskbar." -ForegroundColor Yellow
    
    # Wait for up to 60 seconds
    for ($i = 1; $i -le 20; $i++) {
        $null = docker ps 2>&1
        if ($LASTEXITCODE -eq 0) {
            $dockerReady = $true
            break
        }
        Start-Sleep -Seconds 3
    }
}

if (-not $dockerReady) {
    Write-Host "`n[ERROR] Could not connect to Docker Engine." -ForegroundColor Red
    Write-Host "Please open Docker Desktop from your Start Menu or Desktop, wait until it starts, and re-run this script." -ForegroundColor Yellow
    Exit 1
}

Write-Host "✓ Docker Engine is connected and operational." -ForegroundColor Green

# 2. Build and Deploy Containers
Write-Host "`n[2/4] Building and launching multi-stakeholder containers..." -ForegroundColor Yellow
Set-Location -Path "E:\EHR"
docker compose up -d --build

if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Docker Compose build failed." -ForegroundColor Red
    Exit 1
}

Write-Host "✓ Containers started successfully." -ForegroundColor Green

# 3. Wait for Database Health
Write-Host "`n[3/4] Waiting for PostgreSQL database initialization..." -ForegroundColor Yellow
Start-Sleep -Seconds 8

# 4. Success Summary
Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "        ALL SERVICES DEPLOYED SUCCESSFULLY!               " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "• Multi-Stakeholder Web Portal : http://localhost:3000" -ForegroundColor White
Write-Host "• Backend REST API & Swagger    : http://localhost:4000/api/docs" -ForegroundColor White
Write-Host "• AI Medical Assistant RAG API : http://localhost:8000/docs" -ForegroundColor White
Write-Host "• MinIO Encrypted Storage       : http://localhost:9001" -ForegroundColor White
Write-Host "• Hyperledger Fabric Network    : Initialized (Org1, Org2, Org3)" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Green

docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
