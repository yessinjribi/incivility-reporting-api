#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Complete startup script for Incivility Reporting API
    Starts both backend (Docker) and frontend (Vite) services

.DESCRIPTION
    This script ensures both services are running and accessible:
    - Backend API on http://127.0.0.1:5000
    - PostgreSQL Database on 5432
    - Frontend on http://localhost:5173

.NOTES
    Requires:
    - Docker Desktop running
    - Node.js installed
    - Terminal 1: Run this script once to start backend
    - Terminal 2: Run frontend after this completes
#>

param(
    [switch]$FrontendOnly,
    [switch]$BackendOnly
)

$ErrorActionPreference = "Continue"

# Colors for output
function Write-Success {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Green
}

function Write-Error-Custom {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Red
}

function Write-Info {
    param([string]$Message)
    Write-Host $Message -ForegroundColor Cyan
}

# Header
Clear-Host
Write-Host "╔════════════════════════════════════════════════════════╗" -ForegroundColor Blue
Write-Host "║     INCIVILITY REPORTING API - SERVICE STARTUP         ║" -ForegroundColor Blue
Write-Host "╚════════════════════════════════════════════════════════╝" -ForegroundColor Blue
Write-Host ""

# Backend startup
if (-not $FrontendOnly) {
    Write-Info "🔧 Checking Backend Services..."
    Write-Host ""
    
    # Check if Docker is running
    try {
        $dockerStatus = docker ps -q 2>$null
        if ($dockerStatus) {
            Write-Success "✓ Docker is running"
        } else {
            Write-Error-Custom "✗ Docker is not running. Please start Docker Desktop."
            exit 1
        }
    } catch {
        Write-Error-Custom "✗ Docker command failed. Please ensure Docker is installed."
        exit 1
    }
    
    # Check if containers exist
    $backendContainer = docker ps -a --filter "name=incivility_api" -q 2>$null
    $dbContainer = docker ps -a --filter "name=incivility-reporting-api-db-1" -q 2>$null
    
    if ($backendContainer -and $dbContainer) {
        # Check if they're running
        $backendRunning = docker ps --filter "name=incivility_api" -q 2>$null
        $dbRunning = docker ps --filter "name=incivility-reporting-api-db-1" -q 2>$null
        
        if ($backendRunning -and $dbRunning) {
            Write-Success "✓ Backend containers already running"
            Write-Host "  - API:      http://127.0.0.1:5000" -ForegroundColor Green
            Write-Host "  - Database: 5432" -ForegroundColor Green
        } else {
            Write-Info "📦 Starting backend containers..."
            Push-Location "$PSScriptRoot\backend"
            docker-compose up -d 2>$null
            Pop-Location
            
            # Wait for services to be ready
            Write-Info "⏳ Waiting for services to be ready..."
            Start-Sleep -Seconds 3
            Write-Success "✓ Backend services started"
        }
    } else {
        Write-Info "📦 Initializing backend containers..."
        Push-Location "$PSScriptRoot\backend"
        docker-compose up -d 2>$null
        Pop-Location
        
        Start-Sleep -Seconds 5
        Write-Success "✓ Backend services initialized"
    }
    
    # Test backend connectivity
    Write-Info "🔍 Testing backend connectivity..."
    try {
        $health = Invoke-WebRequest -Uri 'http://127.0.0.1:5000/health' `
            -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop
        if ($health.StatusCode -eq 200) {
            Write-Success "✓ Backend API is healthy"
        }
    } catch {
        Write-Error-Custom "⚠ Backend API not responding yet. It may take a moment to fully start."
    }
    
    # Test database connectivity
    Write-Info "🔍 Verifying database..."
    try {
        $muns = Invoke-WebRequest -Uri 'http://127.0.0.1:5000/api/v1/reports/public/municipalities' `
            -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop
        $munCount = ($muns.Content | ConvertFrom-Json | Measure-Object).Count
        Write-Success "✓ Database loaded with $munCount municipalities"
    } catch {
        Write-Error-Custom "⚠ Could not verify database. Check backend logs."
    }
    
    Write-Host ""
}

# Frontend startup
if (-not $BackendOnly) {
    Write-Info "🎨 Checking Frontend Setup..."
    Write-Host ""
    
    # Check Node.js
    $nodePath = "C:\Program Files\nodejs"
    if (Test-Path $nodePath) {
        Write-Success "✓ Node.js is installed"
    } else {
        Write-Error-Custom "✗ Node.js not found at $nodePath"
        exit 1
    }
    
    # Check if dependencies are installed
    $frontendPath = "$PSScriptRoot\frontend"
    if (Test-Path "$frontendPath\node_modules") {
        Write-Success "✓ Dependencies already installed"
    } else {
        Write-Info "📦 Installing frontend dependencies..."
        Push-Location $frontendPath
        & "$nodePath\npm.cmd" install 2>$null
        Pop-Location
        Write-Success "✓ Dependencies installed"
    }
    
    # Start the dev server
    Write-Info "🚀 Starting Vite dev server..."
    Write-Host ""
    Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Yellow
    Write-Host "  Frontend will start below. This window will stay open." -ForegroundColor Yellow
    Write-Host "  Access it at: http://localhost:5173" -ForegroundColor Yellow
    Write-Host "  Press Ctrl+C to stop the dev server" -ForegroundColor Yellow
    Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Yellow
    Write-Host ""
    
    Push-Location $frontendPath
    $env:PATH = "$nodePath;" + $env:PATH
    & npm run dev
    Pop-Location
}

Write-Host ""
Write-Success "✓ All services are running!"
Write-Host ""
Write-Info "Access Points:"
Write-Host "  - Frontend:  http://localhost:5173" -ForegroundColor Cyan
Write-Host "  - Backend:   http://127.0.0.1:5000" -ForegroundColor Cyan
Write-Host "  - Database:  localhost:5432" -ForegroundColor Cyan
Write-Host ""
