# Caffe-Delucci — Payment integration (Stripe + Firebase Functions)

This project adds a minimal Stripe Checkout integration using Firebase Functions as a secure backend to create Checkout Sessions and process webhooks.

Files added/edited:
- `functions/index.js` — Express API exposing `/create-checkout-session` and `/webhook`.
- `functions/package.json` — server dependencies.
- `index.html` — guarded client helpers (calls backend only when `window.ENABLE_PAYMENTS = true`).

Prerequisites
- Node.js (18+)
- Firebase CLI (installed and logged in)
- Stripe account & test keys
- Optional: Stripe CLI (for local webhook testing)

Quick setup

1. Prepare environment variables

Copy `env.example` to `.env` and fill in your Stripe keys and client URL:

```bash
cp env.example .env
# Edit .env with your real values (do not commit this file!)
```

2. Run automated setup (Unix/macOS)

```bash
bash scripts/setup.sh
```

This script will:
- Load `.env` values
- Set Firebase functions config automatically
- Inject your publishable key into `index.html`

Or on Windows PowerShell:

```bash
.\scripts\setup.ps1
```

3. Enable payments (optional)

After `setup.sh`/`setup.ps1` runs, edit `index.html` and change:

```javascript
window.ENABLE_PAYMENTS = true; // set to true only after deploying backend and adding keys
```

Do this ONLY after you've deployed the backend functions.

4. Deploy backend and frontend

```bash
bash scripts/deploy.sh
```

Or manually:

```bash
firebase deploy --only functions
firebase deploy --only hosting
```

If you host `index.html` on Firebase Hosting and want `/api/*` to be proxied to functions, add this rewrite to `firebase.json`:

```json
"hosting": {
  "rewrites": [
    { "source": "/api/**", "function": "api" }
  ]
}
```

4. Client configuration

The setup scripts automatically inject your Stripe publishable key into `index.html`. After running `setup.sh` or `setup.ps1`, the file will contain your key in this section:

```html
<script>
  window.STRIPE_PUBLISHABLE_KEY = "pk_test_..."; // auto-populated
  window.ENABLE_PAYMENTS = false; // change to true after deploying functions
  window.CLIENT_API_BASE = '/api';
</script>
```

- If you use Firebase Hosting rewrite (already configured in `firebase.json`), `CLIENT_API_BASE='/api'` will work.
- If your functions are on a different domain, update `CLIENT_API_BASE` to the absolute URL.
- Keep `ENABLE_PAYMENTS = false` until you deploy the backend functions and verify they work.

5. Webhook testing (Stripe CLI)

Install and login with the Stripe CLI, then forward events to your function webhook endpoint:

```bash
stripe login
stripe listen --forward-to https://us-central1-YOUR_PROJECT.cloudfunctions.net/api/webhook
```

Trigger a test `checkout.session.completed` event by completing a test Checkout or using the Stripe CLI to send a sample event.

6. Notes & security

- Keep `sk_` keys secret. Use Firebase Functions config (`firebase functions:config:set`) or Cloud Functions environment variables, not client-side code.
- Use the webhook secret to validate incoming Stripe webhooks (the function verifies the signature).
- Orders are initially saved as `status: 'pending'` in Firestore; the webhook updates them to `paid` when Stripe confirms payment.
- For production, enable idempotency, logging, retries and monitor webhook delivery. Add refund and reconciliation logic.

7. Local development

- Use `firebase emulators:start --only functions,hosting` to run functions and hosting locally.
- Use `stripe listen` to forward webhook events to the emulator URL.

8. Helpful commands

```bash
# Install functions deps
cd functions
npm install

# Deploy functions
firebase deploy --only functions

# Run emulators
firebase emulators:start --only functions,hosting

# Listen for stripe webhooks (example)
stripe listen --forward-to http://localhost:5001/YOUR_PROJECT/us-central1/api/webhook
```

If you want, I can:
- Add a `firebase.json` hosting rewrite example into the repo,
- Add a small `scripts/deploy.sh` helper,
- Update `functions/index.js` to use Firebase `functions.config()` exclusively (currently the code supports both `process.env` and `functions.config`).

I added `firebase.json` and cross-platform deploy scripts under `scripts/` to make deploying easier.

Quick usage:

```bash
# Unix / macOS
bash scripts/deploy.sh

# Windows PowerShell
.\scripts\deploy.ps1
```

Notes:
- `firebase.json` rewrites `/api/**` to the `api` function (so client calls to `/api/create-checkout-session` will be proxied to the Function).
- The deploy scripts install `functions` dependencies if missing and deploy functions + hosting.

If you want, I can now update `functions/index.js` to rely only on `functions.config()` (for stricter config), or keep the current dual support. Also I can add a short `env.example` file showing required keys.