# SafePaws AI — Idempotent Health Check & Auto-Start Watchdog
# Checks FastAPI (8000) and Expo Metro (8081). Starts whichever is not responding.
param(
    [switch]$OpenBrowser,
    [switch]$Loop,
    [int]$IntervalSeconds = 20
)

$ErrorActionPreference = "SilentlyContinue"
$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$LogDir = Join-Path $RootDir "logs"
if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

function Test-HttpOk {
    param([string]$Url)
    try {
        $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3
        return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400)
    } catch {
        return $false
    }
}

function Test-PortOpen {
    param([int]$Port)
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $async = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        $connected = $async.AsyncWaitHandle.WaitOne(800, $false)
        if ($connected -and $client.Connected) {
            $client.EndConnect($async)
            $client.Close()
            return $true
        }
        $client.Close()
        return $false
    } catch {
        return $false
    }
}

function Ensure-Services {
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

    # 1. FastAPI AI Vision Microservice (port 8000)
    if (-not (Test-HttpOk "http://127.0.0.1:8000/health") -and -not (Test-PortOpen 8000)) {
        Write-Host "[$timestamp] FastAPI (8000) not running — starting..."
        $outLog = Join-Path $LogDir "fastapi.out.log"
        $errLog = Join-Path $LogDir "fastapi.err.log"
        Start-Process -FilePath "python" `
            -ArgumentList "-m", "uvicorn", "backend.ai_service.main:app", "--host", "0.0.0.0", "--port", "8000" `
            -WorkingDirectory $RootDir `
            -WindowStyle Hidden `
            -RedirectStandardOutput $outLog `
            -RedirectStandardError $errLog
    } else {
        Write-Host "[$timestamp] FastAPI (8000) is running."
    }

    # 2. Expo Metro Bundler (port 8081)
    if (-not (Test-HttpOk "http://127.0.0.1:8081/") -and -not (Test-PortOpen 8081)) {
        Write-Host "[$timestamp] Expo Metro (8081) not running — starting..."
        $outLog = Join-Path $LogDir "expo.out.log"
        $errLog = Join-Path $LogDir "expo.err.log"
        $nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
        if (-not $nodeExe) { $nodeExe = "node" }
        $env:EXPO_NO_TELEMETRY = "1"
        Start-Process -FilePath $nodeExe `
            -ArgumentList "node_modules\expo\bin\cli", "start", "--port", "8081" `
            -WorkingDirectory $RootDir `
            -WindowStyle Hidden `
            -RedirectStandardOutput $outLog `
            -RedirectStandardError $errLog
    } else {
        Write-Host "[$timestamp] Expo Metro (8081) is running."
    }

    if ($OpenBrowser) {
        Start-Process "http://localhost:8081/"
    }
}

if ($Loop) {
    Write-Host "SafePaws watchdog active (checking every ${IntervalSeconds}s). Press Ctrl+C to stop."
    while ($true) {
        Ensure-Services
        Start-Sleep -Seconds $IntervalSeconds
    }
} else {
    Ensure-Services
}
