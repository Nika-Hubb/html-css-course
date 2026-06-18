Param()
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root "functions")
if (-Not (Test-Path node_modules)) {
    Write-Host "Installing functions dependencies..."
    npm install
}

Write-Host "Deploying functions..."
firebase deploy --only functions

Write-Host "Deploying hosting..."
firebase deploy --only hosting

Write-Host "Deployment complete."
