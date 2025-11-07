# SAP JCo Bridge Server - Quick Setup Script
# Java 21 LTS 환경에서 JCo 3.1.0 실행을 위한 설정

param(
    [switch]$CheckOnly,
    [switch]$InstallDeps,
    [switch]$StartServer
)

Write-Host "=== SAP JCo Bridge Server Setup ===" -ForegroundColor Cyan

# Java 21 환경 확인
Write-Host "`nChecking Java 21 environment..." -ForegroundColor Yellow
if ($env:JAVA_HOME) {
    $javaVersion = & "$env:JAVA_HOME\bin\java" -version 2>&1
    if ($javaVersion -match "21\.") {
        Write-Host "✓ Java 21 found: $env:JAVA_HOME" -ForegroundColor Green
    } else {
        Write-Host "✗ Java 21 not found in JAVA_HOME" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "✗ JAVA_HOME not set" -ForegroundColor Red
    exit 1
}

# JCo 라이브러리 확인
Write-Host "`nChecking JCo libraries..." -ForegroundColor Yellow
$libPath = ".\lib"
$requiredFiles = @("sapjco3.jar", "jco-bridge.jar", "gson.jar")

foreach ($file in $requiredFiles) {
    $filePath = Join-Path $libPath $file
    if (Test-Path $filePath) {
        Write-Host "✓ Found: $file" -ForegroundColor Green
    } else {
        Write-Host "✗ Missing: $file" -ForegroundColor Red
        exit 1
    }
}

# 네이티브 라이브러리 확인
$nativeLib = Join-Path $libPath "sapjco3.dll"
if (Test-Path $nativeLib) {
    Write-Host "✓ Found native library: sapjco3.dll" -ForegroundColor Green
} else {
    Write-Host "✗ Missing native library: sapjco3.dll" -ForegroundColor Red
    exit 1
}

# Node.js 의존성 확인
if ($InstallDeps) {
    Write-Host "`nInstalling Node.js dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
        exit 1
    }
}

# .env 파일 확인
Write-Host "`nChecking .env configuration..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "✓ .env file found" -ForegroundColor Green
} else {
    Write-Host "✗ .env file missing" -ForegroundColor Red
    exit 1
}

if ($CheckOnly) {
    Write-Host "`n✓ All checks passed! Ready to run." -ForegroundColor Green
    exit 0
}

if ($StartServer) {
    Write-Host "`nStarting SAP JCo Bridge Server..." -ForegroundColor Yellow
    npm start
}

Write-Host "`n=== Setup completed ===" -ForegroundColor Cyan
