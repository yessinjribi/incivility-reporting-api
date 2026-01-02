#!/usr/bin/env pwsh
<#
.SYNOPSIS
    System Integration Test Script
    Tests all components are connected and working
#>

Clear-Host
Write-Host "╔════════════════════════════════════════════════════════╗" -ForegroundColor Blue
Write-Host "║        SYSTEM INTEGRATION TEST - VERIFICATION          ║" -ForegroundColor Blue
Write-Host "╚════════════════════════════════════════════════════════╝" -ForegroundColor Blue
Write-Host ""

$allPassed = $true

# Test 1: Backend Health
Write-Host "TEST 1: Backend API Health Check" -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri 'http://127.0.0.1:5000/health' `
        -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ PASS: Backend is healthy" -ForegroundColor Green
        $json = $response.Content | ConvertFrom-Json
        Write-Host "  Response: $($json.status)" -ForegroundColor Gray
    }
} catch {
    Write-Host "✗ FAIL: Backend not responding" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Gray
    $allPassed = $false
}
Write-Host ""

# Test 2: Database Connectivity
Write-Host "TEST 2: Database Connectivity" -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri 'http://127.0.0.1:5000/api/v1/reports/public/municipalities' `
        -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        $data = $response.Content | ConvertFrom-Json
        $count = $data | Measure-Object | Select-Object -ExpandProperty Count
        Write-Host "✓ PASS: Database connected, $count municipalities found" -ForegroundColor Green
        if ($count -eq 347) {
            Write-Host "  ✓ Correct count (347 expected)" -ForegroundColor Green
        } else {
            Write-Host "  ⚠ Warning: Expected 347 municipalities, found $count" -ForegroundColor Yellow
        }
    }
} catch {
    Write-Host "✗ FAIL: Could not fetch municipalities" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Gray
    $allPassed = $false
}
Write-Host ""

# Test 3: Incident Categories
Write-Host "TEST 3: Incident Categories" -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri 'http://127.0.0.1:5000/api/v1/reports/public/stats' `
        -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ PASS: Categories endpoint accessible" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠ WARN: Categories endpoint not available (expected in early stage)" -ForegroundColor Yellow
}
Write-Host ""

# Test 4: Frontend Server
Write-Host "TEST 4: Frontend Development Server" -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri 'http://localhost:5173' `
        -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ PASS: Frontend dev server running on port 5173" -ForegroundColor Green
        if ($response.Content -match "<!DOCTYPE html|<html") {
            Write-Host "  ✓ HTML content served correctly" -ForegroundColor Green
        }
    }
} catch {
    Write-Host "✗ FAIL: Frontend not accessible" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Gray
    $allPassed = $false
}
Write-Host ""

# Test 5: Docker Containers
Write-Host "TEST 5: Docker Container Status" -ForegroundColor Cyan
try {
    $apiContainer = docker ps --filter "name=incivility_api" --format "{{.Status}}" 2>$null
    $dbContainer = docker ps --filter "name=incivility-reporting-api-db-1" --format "{{.Status}}" 2>$null
    
    if ($apiContainer -match "Up") {
        Write-Host "✓ PASS: Backend API container running" -ForegroundColor Green
        Write-Host "  Status: $apiContainer" -ForegroundColor Gray
    } else {
        Write-Host "✗ FAIL: Backend API container not running" -ForegroundColor Red
    }
    
    if ($dbContainer -match "Up") {
        Write-Host "✓ PASS: Database container running" -ForegroundColor Green
        Write-Host "  Status: $dbContainer" -ForegroundColor Gray
    } else {
        Write-Host "✗ FAIL: Database container not running" -ForegroundColor Red
    }
} catch {
    Write-Host "⚠ WARN: Could not check Docker status" -ForegroundColor Yellow
    Write-Host "  Ensure Docker is installed and running" -ForegroundColor Gray
}
Write-Host ""

# Test 6: API Base URL Configuration
Write-Host "TEST 6: Frontend Configuration" -ForegroundColor Cyan
$configPath = "$PSScriptRoot\frontend\src\config\index.js"
if (Test-Path $configPath) {
    $configContent = Get-Content $configPath -Raw
    if ($configContent -match "http://127\.0\.0\.1:5000/api/v1") {
        Write-Host "✓ PASS: API base URL correctly configured" -ForegroundColor Green
        Write-Host "  URL: http://127.0.0.1:5000/api/v1" -ForegroundColor Gray
    }
} else {
    Write-Host "⚠ WARN: Config file not found" -ForegroundColor Yellow
}
Write-Host ""

# Test 7: CORS Configuration
Write-Host "TEST 7: CORS Configuration" -ForegroundColor Cyan
$appPath = "$PSScriptRoot\backend\app.py"
if (Test-Path $appPath) {
    $appContent = Get-Content $appPath -Raw
    if ($appContent -match "CORS.*\*") {
        Write-Host "✓ PASS: CORS enabled for all origins" -ForegroundColor Green
    } else {
        Write-Host "⚠ WARN: CORS configuration may need review" -ForegroundColor Yellow
    }
}
Write-Host ""

# Final Summary
Write-Host "╔════════════════════════════════════════════════════════╗" -ForegroundColor Blue
if ($allPassed) {
    Write-Host "║              ALL CRITICAL TESTS PASSED                ║" -ForegroundColor Green
    Write-Host "║     System is ready for use!                          ║" -ForegroundColor Green
} else {
    Write-Host "║           SOME TESTS FAILED - SEE ABOVE               ║" -ForegroundColor Red
    Write-Host "║     Please review errors and restart services         ║" -ForegroundColor Red
}
Write-Host "╚════════════════════════════════════════════════════════╝" -ForegroundColor Blue
Write-Host ""

Write-Host "📋 SYSTEM STATUS:" -ForegroundColor Cyan
Write-Host ""
Write-Host "Frontend:    http://localhost:5173" -ForegroundColor Gray
Write-Host "Backend API: http://127.0.0.1:5000" -ForegroundColor Gray
Write-Host "Database:    localhost:5432" -ForegroundColor Gray
Write-Host ""

Write-Host "🚀 NEXT STEPS:" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Open http://localhost:5173 in your browser" -ForegroundColor Gray
Write-Host "2. Click 'Sign Up' to create an account" -ForegroundColor Gray
Write-Host "3. Select your municipality from the list (347 cities)" -ForegroundColor Gray
Write-Host "4. Complete registration" -ForegroundColor Gray
Write-Host "5. Login and submit an incident report" -ForegroundColor Gray
Write-Host ""

if (-not $allPassed) {
    Write-Host "⚠️  TROUBLESHOOTING:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Backend issues:" -ForegroundColor Yellow
    Write-Host "  docker-compose logs incivility_api" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Frontend issues:" -ForegroundColor Yellow
    Write-Host "  Check browser console (F12)" -ForegroundColor Gray
    Write-Host ""
}
