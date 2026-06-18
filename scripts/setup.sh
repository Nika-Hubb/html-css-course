#!/usr/bin/env bash
set -e

# Load environment variables from .env if present
if [ -f ".env" ]; then
  echo "Loading .env..."
  export $(cat .env | grep -v '#' | xargs)
else
  echo "Warning: .env file not found. Please create it from env.example"
  exit 1
fi

# Validate required keys
if [ -z "$STRIPE_SECRET_KEY" ]; then
  echo "Error: STRIPE_SECRET_KEY not set in .env"
  exit 1
fi
if [ -z "$STRIPE_WEBHOOK_SECRET" ]; then
  echo "Error: STRIPE_WEBHOOK_SECRET not set in .env"
  exit 1
fi
if [ -z "$CLIENT_URL" ]; then
  echo "Error: CLIENT_URL not set in .env"
  exit 1
fi
if [ -z "$STRIPE_PUBLISHABLE_KEY" ]; then
  echo "Error: STRIPE_PUBLISHABLE_KEY not set in .env"
  exit 1
fi

echo "Configuring Firebase functions..."
firebase functions:config:set \
  stripe.secret="$STRIPE_SECRET_KEY" \
  stripe.webhook_secret="$STRIPE_WEBHOOK_SECRET" \
  app.client_url="$CLIENT_URL"

echo "Updating index.html with publishable key..."
# Use sed to update the STRIPE_PUBLISHABLE_KEY value (works on macOS and Linux)
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  sed -i '' "s|window.STRIPE_PUBLISHABLE_KEY = \"\"|window.STRIPE_PUBLISHABLE_KEY = \"$STRIPE_PUBLISHABLE_KEY\"|g" index.html
else
  # Linux
  sed -i "s|window.STRIPE_PUBLISHABLE_KEY = \"\"|window.STRIPE_PUBLISHABLE_KEY = \"$STRIPE_PUBLISHABLE_KEY\"|g" index.html
fi

echo "Setup complete!"
echo ""
echo "Next steps:"
echo "1. Deploy functions:     firebase deploy --only functions"
echo "2. Deploy hosting:       firebase deploy --only hosting"
echo "3. Or run deploy script: bash scripts/deploy.sh"
echo ""
echo "To enable payments in the app, set window.ENABLE_PAYMENTS = true in index.html"
echo "(currently set to false for safety)"
