Param()

# Load environment variables from .env
if (Test-Path ".env") {
    Write-Host "Loading .env..."
    Get-Content ".env" | Where-Object { $_ -notmatch "^#" -and $_ -match "=" } | ForEach-Object {
        $name, $value = $_.Split("=", 2)
        [Environment]::SetEnvironmentVariable($name.Trim(), $value.Trim())
    }
} else {
    Write-Host "Error: .env file not found. Please create it from env.example"
    exit 1
}

# Validate required keys
$required = @("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "CLIENT_URL", "STRIPE_PUBLISHABLE_KEY")
foreach ($key in $required) {
    $value = [Environment]::GetEnvironmentVariable($key)
    if (-not $value) {
        Write-Host "Error: $key not set in .env"
        exit 1
    }
}

Write-Host "Configuring Firebase functions..."
$secretKey = [Environment]::GetEnvironmentVariable("STRIPE_SECRET_KEY")
$webhookSecret = [Environment]::GetEnvironmentVariable("STRIPE_WEBHOOK_SECRET")
$clientUrl = [Environment]::GetEnvironmentVariable("CLIENT_URL")
$publishableKey = [Environment]::GetEnvironmentVariable("STRIPE_PUBLISHABLE_KEY")

firebase functions:config:set `
  stripe.secret="$secretKey" `
  stripe.webhook_secret="$webhookSecret" `
  app.client_url="$clientUrl"

Write-Host "Updating index.html with publishable key..."
$indexPath = "index.html"
$content = Get-Content $indexPath -Raw
$updated = $content -replace 'window\.STRIPE_PUBLISHABLE_KEY = ""', "window.STRIPE_PUBLISHABLE_KEY = `"$publishableKey`""
Set-Content $indexPath $updated -Encoding UTF8

Write-Host "Setup complete!"
Write-Host ""
Write-Host "Next steps:"
Write-Host "1. Deploy functions:     firebase deploy --only functions"
Write-Host "2. Deploy hosting:       firebase deploy --only hosting"
Write-Host "3. Or run deploy script: .\scripts\deploy.ps1"
Write-Host ""
Write-Host "To enable payments in the app, set window.ENABLE_PAYMENTS = true in index.html"
Write-Host "(currently set to false for safety)"
