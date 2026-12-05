# Dayem دايم — Customer retention platform

**عملاؤك.. دايماً معك · Keep your customers. Always.**

Dayem is a multi-business (SaaS) platform. Each business stores its customers and their policies or subscriptions. Dayem then reminds those customers on **WhatsApp and SMS** before anything expires, and can attach renewal offers or run promotional campaigns. Businesses pay Dayem by subscription, and every payment gets a **ZATCA tax invoice**.

Example: an insurance company uploads its policy holders. Dayem messages each one 30 days and 14 days before expiry (the 14-day message carries a renewal discount), then sends a last SMS 3 days before.

## What's inside

| Part | File | What it does |
|---|---|---|
| Landing page | `index.html` | Features, use cases, pricing, payment methods, compliance, FAQ (AR/EN) |
| Business app | `app.html` | Dashboard, customers (CSV import/export), subscriptions & policies, auto-reminder rules, message templates with live preview, offers, campaigns, message log, plan & checkout with promo codes, invoices, settings |
| Admin panel | `admin.html` | Revenue/MRR, businesses (suspend, change plan, connect WhatsApp/SMS sender), plans, promo codes, invoices (date filter, VAT totals, credit notes), payments (confirm bank transfers), seller settings, audit log |
| Tax invoice | `invoice.html` | Bilingual Tax / Simplified Tax Invoice and Credit Note with a ZATCA TLV QR code, printable to PDF (A4) |
| Shared engine | `assets/js/engine.js` | Reminder scheduling, quiet hours, consent, STOP keywords, VAT, promo validation, ZATCA QR. The browser and the server run the same file |
| Backend | `functions/index.js` | Scheduled reminders (daily 10:00 Riyadh), scheduled campaigns, WhatsApp/SMS sending, Moyasar payments + webhook, invoice numbering, admin actions, PDPL export/erase |
| Security | `firestore.rules` | Strict isolation per business. Only the server can touch plans, invoices, payments and promo codes |

The pages work on phones, tablets and desktops, in Arabic (right-to-left) and English. Everything runs without a build step.

## Two modes

- **Demo mode** (default, `assets/js/config.js` → `mode: 'demo'`). Everything runs in the browser with sample data, so it is good for showing the product on GitHub Pages. **No real messages or payments are sent.** You can log in as the business demo or the admin demo from the login screen.
- **Live mode** (`mode: 'firebase'`). Real accounts (email, Google or Apple sign-in), database, sending and payments. Set it up as described below.

## Live on GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / root. The site is served at `https://abdulhafedhhamood.github.io/dayem/`.

## Going live — step by step

1. **Firebase project.** Create one at console.firebase.google.com and upgrade it to the **Blaze** plan (Cloud Functions require it).
   - Create **Firestore** in region **`me-central2` (Dammam)** so data stays inside Saudi Arabia.
   - Enable **Authentication → Email/Password**.
   - Add a Web app and copy its config into `assets/js/config.js`, then set `mode: 'firebase'`.
   - Add your GitHub Pages domain under Authentication → Settings → Authorized domains.
   - **Google sign-in:** Authentication → Sign-in method → Google → Enable. Nothing else is needed.
   - **Apple sign-in:** this needs an Apple Developer account (99 USD a year).
     - In Apple Developer → Identifiers, create a **Services ID**, enable *Sign in with Apple*, and add the return URL `https://<project>.firebaseapp.com/__/auth/handler`.
     - Create a **Key** with Sign in with Apple enabled.
     - In Firebase → Sign-in method → Apple, enter the Services ID, Team ID, Key ID and private key.
   - The first time someone signs in with Google or Apple, Dayem asks for their business name, mobile and country, then creates their business account with a 14-day trial.
   - The buttons use generic icons. If you publish native apps, swap in the official button artwork from Google's and Apple's brand guidelines, because App Review checks it.
2. **Install the Firebase CLI** and deploy:

   ```bash
   npm i -g firebase-tools && firebase login && firebase use --add
   cd functions && npm install && cp .env.example .env && cd ..
   firebase deploy --only firestore,functions
   ```

3. **Secrets.** Set these with `firebase functions:secrets:set NAME`:
   - `MOYASAR_SECRET_KEY`, `MOYASAR_WEBHOOK_SECRET`
   - `WA_TOKEN`, `WA_APP_SECRET`, `WA_VERIFY_TOKEN`
   - `SMS_API_KEY`
4. **Seed and admin.** Sign up once on `app.html` with your own email. Then run:

   ```bash
   cd functions && GOOGLE_APPLICATION_CREDENTIALS=key.json node scripts/seed.js you@company.com
   ```

   Open `admin.html` → Settings and enter your **real legal name, VAT number, CR, address and IBAN**. These details appear on every invoice.
5. **Payments (Moyasar).** Open a merchant account at moyasar.com. They are SAMA-licensed and support mada, Visa, Mastercard, Apple Pay and STC Pay.
   - Put the *publishable* key in `config.js` and the *secret* key in secrets.
   - Point the webhook to `https://me-central2-<project>.cloudfunctions.net/moyasarWebhook` (event `payment_paid`).
   - Apple Pay also needs domain verification in the Moyasar dashboard.
   - Bank transfers need no gateway: the business requests one, and you confirm it in Admin → Payments.
6. **WhatsApp.** Use the Meta WhatsApp Cloud API directly, or Kapso (set `WA_PROVIDER=kapso` and use Kapso's Meta-compatible base URL in `WA_API_BASE`). For each business:
   - Register their number and enter its `phone_number_id` in Admin → Businesses → Edit.
   - Get templates approved by Meta. The template name and text in Dayem must match the approved one. Variables are sent in the order they appear (`{{name}}`, `{{item}}`, …). Marketing templates must include the opt-out line.
   - Set the Meta webhook to `…/whatsappWebhook`. It updates delivery statuses and handles **STOP / إيقاف** opt-outs automatically.
7. **SMS.** Use a CST-licensed Saudi provider: **Taqnyat** (`SMS_PROVIDER=taqnyat`) or **Unifonic** (`SMS_PROVIDER=unifonic`). Register each business's sender name. Promotional senders must end in **`-AD`**. Enter the approved senders in Admin → Businesses → Edit.

## Compliance built in

- **ZATCA (e-invoicing).**
  - Sequential invoice numbers and the issue date and time.
  - Seller and buyer VAT numbers.
  - 15% VAT per line and in totals.
  - QR code in TLV/Base64 format (tags 1–5).
  - The title switches between **Tax Invoice** (buyer has a VAT number, B2B) and **Simplified Tax Invoice**.
  - Invoices are never deleted. Refunds are issued as **credit notes** that reference the original invoice.
  - ⚠️ **Phase 2 (Fatoora integration)** also requires XML/UBL invoices, a cryptographic stamp and a CSID from ZATCA, and clearance or reporting through the Fatoora API. Add these when ZATCA notifies your company of its integration wave, or connect a certified e-invoicing provider.
- **PDPL (personal data protection).**
  - Per-customer marketing consent, with its source and date recorded.
  - Opt-out stops all promotional messages.
  - Full erasure of a customer together with their subscriptions and messages.
  - Export of all business data.
  - In-Kingdom data region (`me-central2`).
  - Privacy policy and terms drafts (`privacy.html`, `terms.html`).
- **CST (messaging rules).**
  - No promotional messages without consent.
  - Promotional messages are blocked between **20:00 and 09:00** Riyadh time by default (each business can configure this).
  - Opt-out wording is added automatically to every promotional message.
  - STOP / إيقاف keywords are handled.
  - `-AD` sender enforcement for promotional SMS.
  - Service reminders and marketing are kept separate.

> ⚠️ This is software, not legal advice. Before charging real customers, have a Saudi lawyer review `terms.html` and `privacy.html` and fill in the [bracketed] details. Have your accountant confirm VAT treatment for customers outside the Kingdom; the rate is configurable in Admin → Settings.

## Local testing

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node -e "require('./assets/js/engine.js')"   # engine loads in Node too
```

## Roadmap ideas

- Email channel
- Customer self-service renewal page with online payment
- Fatoora Phase 2 integration
- API keys for businesses
- Multiple users per business with roles
- Reminders to the business before its own Dayem plan expires
