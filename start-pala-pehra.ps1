# Run from a Windows machine after completing README installation steps.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
Set-Location -LiteralPath $root

function Wait-ForService {
    param([string]$Name, [string]$Url, [int]$TimeoutSeconds = 240)
    Write-Host "Waiting for $Name..." -ForegroundColor Cyan
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 10
            if ($response.StatusCode -eq 200) {
                Write-Host "$Name is ready." -ForegroundColor Green
                return
            }
        } catch {
            Start-Sleep -Seconds 2
        }
    }
    throw "$Name did not become ready. Check its separate terminal for errors."
}

function Start-ServiceWindow {
    param([string]$Directory, [string]$Command)
    Start-Process -FilePath 'powershell.exe' -WorkingDirectory $Directory -ArgumentList @(
        '-NoLogo', '-NoExit', '-Command', $Command
    )
}

try {
    foreach ($tool in @('docker', 'sam', 'npm.cmd')) {
        if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
            throw "Missing $tool. Complete the prerequisites in README.md."
        }
    }
    foreach ($path in @('.venv\Scripts\python.exe', 'aws\template.yaml', 'frontend\package.json', 'frontend\node_modules\.bin\vite.cmd')) {
        if (-not (Test-Path -LiteralPath (Join-Path $root $path))) {
            throw "Missing $path. Place this script in the project root and complete the README installation steps."
        }
    }

    & docker info --format '{{.ServerVersion}}' | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw 'Docker is not ready. Open Docker Desktop, wait for Engine running, and retry.'
    }

    foreach ($port in @(3001, 8000, 5173)) {
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
            throw "Port $port is already in use. Stop the existing development server and retry."
        }
    }

    Write-Host 'Building AWS frost engine...' -ForegroundColor Cyan
    Push-Location (Join-Path $root 'aws')
    try {
        & sam build
        if ($LASTEXITCODE -ne 0) { throw 'SAM build failed.' }
    } finally {
        Pop-Location
    }

    Start-ServiceWindow -Directory (Join-Path $root 'aws') -Command "sam local start-api --port 3001 --warm-containers EAGER"
    Wait-ForService -Name 'AWS frost engine' -Url 'http://127.0.0.1:3001/health'

    Start-ServiceWindow -Directory $root -Command "& '.\.venv\Scripts\python.exe' -m uvicorn main:app --app-dir backend --port 8000"
    Wait-ForService -Name 'FastAPI backend' -Url 'http://127.0.0.1:8000/docs'

    Start-ServiceWindow -Directory (Join-Path $root 'frontend') -Command "npm.cmd run dev -- --port 5173 --strictPort"
    Wait-ForService -Name 'React frontend' -Url 'http://localhost:5173/'

    Write-Host 'Pala Pehra is ready! Keep all three service windows open.' -ForegroundColor Green
    Start-Process 'http://localhost:5173/'
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host 'If any service windows opened, inspect their output and stop them before retrying.'
    exit 1
}
