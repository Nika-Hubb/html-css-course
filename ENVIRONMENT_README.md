Environment & setup quick reference

1) Copy `env.example` to `.env` and edit with your real Stripe keys and client URL:

```bash
cp env.example .env
```

2) Run the automated setup script (loads env, sets Firebase config, injects publishable key):

**Unix / macOS:**
```bash
bash scripts/setup.sh
```

**Windows PowerShell:**
```bash
.\scripts\setup.ps1
```

3) The setup script will:
   - Validate all required environment variables
   - Configure Firebase functions with secrets (using `firebase functions:config:set`)
   - Automatically inject `STRIPE_PUBLISHABLE_KEY` into `index.html`
   - Provide next-step instructions

4) Enable payments (optional, edit index.html):

```javascript
window.ENABLE_PAYMENTS = true; // only after deploying functions
```

5) Deploy:

```bash
bash scripts/deploy.sh  # or: firebase deploy --only functions hosting
```

6) Local webhook testing with Stripe CLI:

```bash
stripe login
stripe listen --forward-to http://localhost:5001/YOUR_PROJECT/us-central1/api/webhook
```

Replace `YOUR_PROJECT` with your Firebase project id.

**Security notes:**
- `.env` is in `.gitignore` — do NOT commit it
- Never commit real Stripe keys to version control
- Use `firebase functions:config:set` to securely store secrets in Cloud Functions
