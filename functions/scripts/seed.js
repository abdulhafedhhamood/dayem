/**
 * One-time setup of a fresh Firebase project.
 *   cd functions && npm install
 *   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
 *   node scripts/seed.js you@yourcompany.com
 * Creates the plans, platform settings and makes the given (already signed-up) email an admin.
 */
'use strict';
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
const plans = [
  { id: 'starter', order: 1, name: 'الأساسية', nameEn: 'Starter', priceMonthly: 149, priceYearly: 1490, customerLimit: 1000, messageQuota: 500, popular: false, active: true,
    features: 'حتى 1,000 عميل|500 رسالة شهرياً|تذكيرات واتساب وSMS|فواتير ضريبية', featuresEn: 'Up to 1,000 customers|500 messages / month|WhatsApp & SMS reminders|ZATCA tax invoices' },
  { id: 'growth', order: 2, name: 'النمو', nameEn: 'Growth', priceMonthly: 349, priceYearly: 3490, customerLimit: 5000, messageQuota: 2500, popular: true, active: true,
    features: 'حتى 5,000 عميل|2,500 رسالة شهرياً|حملات وعروض وأكواد خصم|تقارير التجديد', featuresEn: 'Up to 5,000 customers|2,500 messages / month|Campaigns, offers & codes|Renewal reports' },
  { id: 'business', order: 3, name: 'الأعمال', nameEn: 'Business', priceMonthly: 799, priceYearly: 7990, customerLimit: 25000, messageQuota: 10000, popular: false, active: true,
    features: 'حتى 25,000 عميل|10,000 رسالة شهرياً|أولوية الدعم|ربط API', featuresEn: 'Up to 25,000 customers|10,000 messages / month|Priority support|API access' }
];
(async () => {
  for (const p of plans) { const { id, ...rest } = p; await db.doc(`plans/${id}`).set(rest, { merge: true }); }
  const methods = { card: true, applepay: true, stcpay: true, bank: true };
  await db.doc('settings/platform').set({ sellerName: 'اسم شركتك القانوني', sellerNameEn: 'Your Company Legal Name', sellerVat: '300000000000003', sellerCr: '', sellerAddress: '', sellerAddressEn: '',
    invoicePrefix: 'DYM', vatRates: { SA: 15, default: 15 }, bankName: '', iban: '', methods }, { merge: true });
  await db.doc('settings/public').set({ methods, bankName: '', iban: '', vatRates: { SA: 15, default: 15 } }, { merge: true });
  await db.doc('promoCodes/LAUNCH30').set({ code: 'LAUNCH30', type: 'percent', value: 30, cycles: 'any', plans: [], startsAt: '', expiresAt: '', maxRedemptions: 100, redemptions: 0, perTenant: 1, firstPaymentOnly: true, active: true }, { merge: true });
  const email = process.argv[2];
  if (email) { const u = await admin.auth().getUserByEmail(email); await db.doc(`admins/${u.uid}`).set({ email, createdAt: new Date().toISOString() }); console.log('Admin granted to', email); }
  console.log('Seed complete. Now open admin.html → Settings and enter your real legal name, VAT number, CR and IBAN.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
