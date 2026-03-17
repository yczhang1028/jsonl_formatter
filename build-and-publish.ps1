param(
    [switch]$SkipPublish,
    [switch]$OpenVsxOnly,
    [switch]$MarketplaceOnly
)

Write-Host "JSONL Formatter - Build and Publish" -ForegroundColor Cyan

if ($OpenVsxOnly -and $MarketplaceOnly) {
    Write-Host "ERROR: Choose only one of -OpenVsxOnly or -MarketplaceOnly." -ForegroundColor Red
    exit 1
}

function Import-DotEnv {
    param([string]$Path)

    if (!(Test-Path $Path)) {
        return
    }

    foreach ($line in Get-Content $Path) {
        if ([string]::IsNullOrWhiteSpace($line) -or $line.Trim().StartsWith("#")) {
            continue
        }

        $parts = $line -split "=", 2
        if ($parts.Length -ne 2) {
            continue
        }

        $key = $parts[0].Trim()
        $value = $parts[1].Trim().Trim('"').Trim("'")
        [Environment]::SetEnvironmentVariable($key, $value, "Process")
    }
}

Import-DotEnv ".env"

$package = Get-Content package.json | ConvertFrom-Json
$name = $package.name
$publisher = $package.publisher
$version = $package.version
$buildDir = "builds"
$vsixFile = Join-Path $buildDir "$name-$version.vsix"
$openVsxToken = $env:OPEN_VSX_TOKEN
$marketplaceToken = $env:VSCE_PAT

Write-Host "Name: $name" -ForegroundColor Green
Write-Host "Version: $version" -ForegroundColor Green

Write-Host "Building extension..." -ForegroundColor Blue
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Build failed." -ForegroundColor Red
    exit 1
}

if (!(Test-Path $buildDir)) {
    New-Item -ItemType Directory -Path $buildDir | Out-Null
}

Write-Host "Packaging VSIX..." -ForegroundColor Blue
npx vsce package --out $vsixFile
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Package failed." -ForegroundColor Red
    exit 1
}

Write-Host "VSIX ready: $vsixFile" -ForegroundColor Green

if ($SkipPublish) {
    Write-Host "Skip publish enabled. Build/package finished." -ForegroundColor Yellow
    exit 0
}

$publishOpenVsx = -not $MarketplaceOnly
$publishMarketplace = -not $OpenVsxOnly

if ($publishOpenVsx) {
    if ([string]::IsNullOrWhiteSpace($openVsxToken)) {
        Write-Host "Skipping Open VSX publish: OPEN_VSX_TOKEN not found." -ForegroundColor Yellow
    } else {
        Write-Host "Publishing to Open VSX..." -ForegroundColor Blue
        npx ovsx publish $vsixFile -p $openVsxToken
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERROR: Open VSX publish failed." -ForegroundColor Red
            exit 1
        }

        Write-Host "Open VSX: https://open-vsx.org/extension/$publisher/$name" -ForegroundColor Cyan
    }
}

if ($publishMarketplace) {
    if ([string]::IsNullOrWhiteSpace($marketplaceToken)) {
        Write-Host "Skipping VS Code Marketplace publish: VSCE_PAT not found." -ForegroundColor Yellow
    } else {
        Write-Host "Publishing to VS Code Marketplace..." -ForegroundColor Blue
        npx vsce publish --packagePath $vsixFile -p $marketplaceToken
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERROR: VS Code Marketplace publish failed." -ForegroundColor Red
            exit 1
        }

        Write-Host "Marketplace search target: JSONL Formatter / jsonl / ndjson" -ForegroundColor Cyan
    }
}

Write-Host "Done." -ForegroundColor Green