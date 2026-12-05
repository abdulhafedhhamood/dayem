/**
 * Dayem — Firebase Cloud Functions (Node 20, firebase-functions v2)
 * All money, invoices, plan activation and message sending happen here, never in the browser.
 */
'use strict';
const admin = require('firebase-admin');
const crypto = require('crypto');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions, logger } = require('firebase-functions/v2');
const { defineSecret, defineString } = require('firebase-functions/params');
const E = require('./engine');

admin.initializeApp();
const db = admin.firestore();
const FieldValue = admin.firestore.FieldValue;

setGlobalOptions({ region: 'me-central2', maxInstances: 20 });

// Secrets: `firebase functions:secrets:set NAME`
const MOYASAR_SECRET_KEY = defineSecret('MOYASAR_SECRET_KEY');
const MOYASAR_WEBHOOK_SECRET = defineSecret('MOYASAR_WEBHOOK_SECRET');
const WA_TOKEN = defineSecret('WA_TOKEN');           // Meta access token or Kapso API key
const WA_APP_SECRET = defineSecret('WA_APP_SECRET'); // Meta app secret (webhook signature)
const WA_VERIFY_TOKEN = defineSecret('WA_VERIFY_TOKEN');
const SMS_API_KEY = defineSecret('SMS_API_KEY');     // Taqnyat bearer token or Unifonic AppSid
// Plain config (.env file in functions/)
const WA_PROVIDER = defineString('WA_PROVIDER', { default: 'meta' });        // meta | kapso
const WA_API_BASE = defineString('WA_API_BASE', { default: 'https://graph.facebook.com/v21.0' });
const SMS_PROVIDER = defineString('SMS_PROVIDER', { default: 'taqnyat' });   // taqnyat | unifonic | none
const APP_URL = defineString('APP_URL', { default: 'https://abdulhafedhhamood.github.io/dayem' });

const SEND_SECRETS = [WA_TOKEN, SMS_API_KEY];
const PAY_SECRETS = [MOYASAR_SECRET_KEY];
const TENANT_COLS = ['customers', 'contracts', 'rules', 'templates', 'offers', 'campaigns', 'messages'];

/* ------------------------------------------------------------------ helpers */
const nowISO = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
const snapList = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
function need(cond, code, msg) { if (!cond) throw new HttpsError(code, msg || code); }

async function ctxUser(req) {
  need(req.auth, 'unauthenticated', 'Sign in first');
  const uid = req.auth.uid;
  const [u, a] = await Promise.all([db.doc(`users/${uid}`).get(), db.doc(`admins/${uid}`).get()]);
  return { uid, email: req.auth.token.email || '', tenantId: u.exists ? u.data().tenantId : null, isAdmin: a.exists };
}
async function requireTenant(req) { const u = await ctxUser(req); need(u.tenantId, 'failed-precondition', 'no_tenant'); return u; }
async function requireAdmin(req) { const u = await ctxUser(req); need(u.isAdmin, 'permission-denied', 'forbidden'); return u; }
async function audit(actor, action, details) {
  await db.collection('audit').add({ at: nowISO(), actor: actor || 'system', action, details: String(details || '').slice(0, 500) });
}
async function settings() { const s = await db.doc('settings/platform').get(); return s.exists ? s.data() : {}; }
async function getPlan(id) { const p = await db.doc(`plans/${id}`).get(); need(p.exists, 'not-found', 'not_found'); return { id: p.id, ...p.data() }; }

/* ------------------------------------------------------------------ onboarding */
exports.createTenant = onCall(async (req) => {
  need(req.auth, 'unauthenticated');
  const uid = req.auth.uid;
  const name = String(req.data.businessName || '').trim().slice(0, 120);
  need(name.length >= 2, 'invalid-argument', 'required');
  const phone = E.normalizePhone(req.data.phone);
  const country = /^[A-Z]{2}$|^OTHER$/.test(req.data.country || '') ? req.data.country : 'SA';
  const userRef = db.doc(`users/${uid}`);
  const tRef = db.collection('tenants').doc();
  await db.runTransaction(async (tx) => {
    const u = await tx.get(userRef);
    need(!u.exists, 'already-exists', 'already_has_tenant');
    tx.set(tRef, {
      name, plan: 'starter', cycle: 'monthly', status: 'trial', trialEnds: E.addDaysISO(E.todayISO(), 14), paidUntil: '', country, createdAt: nowISO(),
      profile: { name, nameEn: '', phone, email: req.auth.token.email || '', country }, settings: { quietStart: 20, quietEnd: 9, timezone: 'Asia/Riyadh' }, usage: {}, channels: {}, ownerUid: uid
    });
    tx.set(userRef, { tenantId: tRef.id, role: 'owner', email: req.auth.token.email || '', createdAt: nowISO() });
  });
  // starter content
  const b = db.batch();
  const tpl = tRef.collection('templates');
  b.set(tpl.doc('tpl_ar'), { name: 'تذكير تجديد (عربي)', kind: 'service', channel: 'whatsapp', lang: 'ar', waTemplateName: 'renewal_reminder_ar', createdAt: nowISO(),
    body: 'مرحباً {{name}} 👋\nنذكّرك بأن {{item}} رقم {{number}} لدى {{business}} ينتهي بتاريخ {{expiry}} (بعد {{days}} يوم).\nجدّد الآن: {{renew_link}}' });
  b.set(tpl.doc('tpl_en'), { name: 'Renewal reminder (EN)', kind: 'service', channel: 'whatsapp', lang: 'en', waTemplateName: 'renewal_reminder_en', createdAt: nowISO(),
    body: 'Hello {{name}},\nYour {{item}} ({{number}}) with {{business}} expires on {{expiry}} — in {{days}} days.\nRenew here: {{renew_link}}' });
  b.set(tRef.collection('rules').doc('rule14'), { name: 'قبل أسبوعين', category: 'all', daysBefore: 14, channel: 'whatsapp', templateId: 'tpl_ar', offerId: '', active: true, createdAt: nowISO() });
  b.set(tRef.collection('rules').doc('rule3'), { name: 'تذكير أخير', category: 'all', daysBefore: 3, channel: 'whatsapp', templateId: 'tpl_ar', offerId: '', active: true, createdAt: nowISO() });
  await b.commit();
  await audit(req.auth.token.email, 'tenant.signup', name);
  return { tenantId: tRef.id };
});

/* Enforce plan customer limit for direct client writes */
exports.enforceCustomerLimit = onDocumentCreated('tenants/{tid}/customers/{cid}', async (event) => {
  const tid = event.params.tid;
  const t = (await db.doc(`tenants/${tid}`).get()).data() || {};
  const plan = (await db.doc(`plans/${t.plan || 'starter'}`).get()).data() || { customerLimit: 1000 };
  const count = (await db.collection(`tenants/${tid}/customers`).count().get()).data().count;
  if (count > Number(plan.customerLimit || 1000)) {
    await event.data.ref.delete();
    logger.warn('customer over limit removed', { tid });
  }
});

/* ------------------------------------------------------------------ sending */
function tenantActive(t) {
  const today = E.todayISO();
  if (t.status === 'trial') return !t.trialEnds || t.trialEnds >= today;
  if (t.status === 'active') return !t.paidUntil || E.daysBetween(t.paidUntil, today) <= 3; // 3-day grace
  return false;
}
async function quotaFor(t) { const p = await db.doc(`plans/${t.plan}`).get(); return p.exists ? Number(p.data().messageQuota || 0) : 100; }

async function sendWhatsApp(t, m) {
  const phoneId = (t.channels || {}).waPhoneNumberId;
  if (!phoneId) throw new Error('whatsapp_not_connected');
  const payload = m.waTemplateName
    ? { messaging_product: 'whatsapp', to: m.to, type: 'template', template: { name: m.waTemplateName, language: { code: m.lang === 'en' ? 'en' : 'ar' },
        components: [{ type: 'body', parameters: (m.waParams || []).map((v) => ({ type: 'text', text: String(v || '-') })) }] } }
    : { messaging_product: 'whatsapp', to: m.to, type: 'text', text: { body: m.body } };
  if (m.waTemplateName && !(m.waParams || []).length) delete payload.template.components;
  const headers = { 'Content-Type': 'application/json' };
  if (WA_PROVIDER.value() === 'kapso') headers['X-API-Key'] = WA_TOKEN.value(); else headers.Authorization = `Bearer ${WA_TOKEN.value()}`;
  const r = await fetch(`${WA_API_BASE.value()}/${encodeURIComponent(phoneId)}/messages`, { method: 'POST', headers, body: JSON.stringify(payload) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || `whatsapp_http_${r.status}`);
  return (j.messages && j.messages[0] && j.messages[0].id) || '';
}
async function sendSMS(t, m) {
  const ch = t.channels || {};
  const sender = m.kind === 'promo' ? ch.smsSenderPromo : ch.smsSender;
  if (!sender) throw new Error('sms_sender_not_approved');
  if (m.kind === 'promo' && !/-AD$/i.test(sender)) throw new Error('promo_sender_must_end_with_AD');
  const p = SMS_PROVIDER.value();
  if (p === 'taqnyat') {
    const r = await fetch('https://api.taqnyat.sa/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SMS_API_KEY.value()}` }, body: JSON.stringify({ recipients: [m.to], body: m.body, sender }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || (j.statusCode && j.statusCode >= 300)) throw new Error(j.message || `sms_http_${r.status}`);
    return String(j.messageId || '');
  }
  if (p === 'unifonic') {
    const body = new URLSearchParams({ AppSid: SMS_API_KEY.value(), SenderID: sender, Recipient: m.to, Body: m.body });
    const r = await fetch('https://el.cloud.unifonic.com/rest/SMS/messages', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false || j.success === 'false') throw new Error(j.message || `sms_http_${r.status}`);
    return String((j.data && j.data.MessageID) || '');
  }
  throw new Error('sms_provider_not_configured');
}
/** Persist (idempotently, doc id = key) and send each message. */
async function deliver(tid, t, msgs) {
  const mk = E.monthKey(E.todayISO());
  let sent = 0, dup = 0, failed = 0;
  for (const m of msgs) {
    const ref = db.doc(`tenants/${tid}/messages/${m.key}`);
    try { await ref.create({ ...m, status: 'queued', createdAt: nowISO() }); } catch (e) { dup++; continue; }
    try {
      const pid = m.channel === 'sms' ? await sendSMS(t, m) : await sendWhatsApp(t, m);
      await ref.update({ status: 'sent', providerId: pid, sentAt: nowISO() });
      if (pid) await db.doc(`providerIndex/${pid.replace(/\//g, '_')}`).set({ tenantId: tid, messageId: m.key });
      sent++;
    } catch (e) {
      failed++;
      await ref.update({ status: 'failed', error: String(e.message || e).slice(0, 300) });
    }
    await db.doc(`tenants/${tid}`).update({ [`usage.${mk}`]: FieldValue.increment(1) });
  }
  return { sent, dup, failed };
}
async function loadTenantData(tid, cols) {
  const out = {};
  await Promise.all(cols.map(async (c) => { out[c] = snapList(await db.collection(`tenants/${tid}/${c}`).get()); }));
  return out;
}
async function processTenant(tid) {
  const tSnap = await db.doc(`tenants/${tid}`).get();
  if (!tSnap.exists) return { created: 0, skipped: [] };
  const t = { id: tid, ...tSnap.data() };
  if (!tenantActive(t)) return { created: 0, skipped: [{ reason: 'quota' }], inactive: true };
  const d = await loadTenantData(tid, ['customers', 'contracts', 'rules', 'templates', 'offers']);
  const now = new Date(), tz = (t.settings && t.settings.timezone) || E.TZ;
  const r = E.computeDueReminders({ today: E.todayISO(now, tz), hour: E.hourIn(now, tz), tenant: t, ...d, sentKeys: {},
    usedThisMonth: Number((t.usage || {})[E.monthKey(E.todayISO())] || 0), quota: await quotaFor(t) });
  const res = await deliver(tid, t, r.due);
  return { created: res.sent + res.failed, failed: res.failed, skipped: r.skipped };
}

exports.runRemindersNow = onCall({ secrets: SEND_SECRETS }, async (req) => {
  const u = await requireTenant(req);
  return processTenant(u.tenantId);
});

exports.dailyReminders = onSchedule({ schedule: '0 10 * * *', timeZone: 'Asia/Riyadh', secrets: SEND_SECRETS, timeoutSeconds: 540, memory: '512MiB' }, async () => {
  const today = E.todayISO();
  const tenants = snapList(await db.collection('tenants').where('status', 'in', ['active', 'trial']).get());
  for (const t of tenants) {
    // lifecycle: end expired trials / unpaid plans
    if (t.status === 'trial' && t.trialEnds && t.trialEnds < today) { await db.doc(`tenants/${t.id}`).update({ status: 'expired' }); continue; }
    if (t.status === 'active' && t.paidUntil && E.daysBetween(t.paidUntil, today) > 3) { await db.doc(`tenants/${t.id}`).update({ status: 'suspended' }); continue; }
    try { const r = await processTenant(t.id); logger.info('reminders', { tenant: t.id, created: r.created }); } catch (e) { logger.error('tenant failed', t.id, e); }
  }
});

async function runCampaign(tid, campaignId, actor) {
  const t = { id: tid, ...(await db.doc(`tenants/${tid}`).get()).data() };
  need(tenantActive(t), 'failed-precondition', 'suspended');
  const cRef = db.doc(`tenants/${tid}/campaigns/${campaignId}`);
  const c = await cRef.get(); need(c.exists, 'not-found', 'not_found');
  const camp = { id: c.id, ...c.data() };
  need(camp.status !== 'sent' && camp.status !== 'sending', 'failed-precondition', 'already_sent');
  const now = new Date(), tz = (t.settings && t.settings.timezone) || E.TZ, st = t.settings || {};
  need(!E.isQuietHour(E.hourIn(now, tz), st.quietStart != null ? st.quietStart : 20, st.quietEnd != null ? st.quietEnd : 9), 'failed-precondition', 'r_quiet_hours');
  await cRef.update({ status: 'sending' });
  const [tpl, offer, customers] = await Promise.all([db.doc(`tenants/${tid}/templates/${camp.templateId}`).get(), camp.offerId ? db.doc(`tenants/${tid}/offers/${camp.offerId}`).get() : null, db.collection(`tenants/${tid}/customers`).get()]);
  const r = E.computeCampaign({ campaign: camp, template: tpl.exists ? { id: tpl.id, ...tpl.data(), kind: 'promo' } : null, offer: offer && offer.exists ? { id: offer.id, ...offer.data() } : null,
    tenant: t, customers: snapList(customers), hour: E.hourIn(now, tz), usedThisMonth: Number((t.usage || {})[E.monthKey(E.todayISO())] || 0), quota: await quotaFor(t) });
  const res = await deliver(tid, t, r.due);
  await cRef.update({ status: 'sent', sentAt: nowISO(), stats: { sent: res.sent, failed: res.failed, skipped: r.skipped.length } });
  await audit(actor, 'campaign.send', `${tid}/${campaignId} sent=${res.sent}`);
  return { created: res.sent + res.failed, skipped: r.skipped };
}
exports.sendCampaign = onCall({ secrets: SEND_SECRETS, timeoutSeconds: 540 }, async (req) => {
  const u = await requireTenant(req);
  return runCampaign(u.tenantId, String(req.data.campaignId || ''), u.email);
});
exports.scheduledCampaigns = onSchedule({ schedule: 'every 30 minutes', timeZone: 'Asia/Riyadh', secrets: SEND_SECRETS, timeoutSeconds: 540 }, async () => {
  const today = E.todayISO();
  const due = await db.collectionGroup('campaigns').where('status', '==', 'scheduled').where('scheduledAt', '<=', today).get();
  for (const d of due.docs) {
    const tid = d.ref.parent.parent.id;
    try { await runCampaign(tid, d.id, 'scheduler'); } catch (e) { logger.info('campaign deferred', tid, d.id, e.message); }
  }
});

/* ------------------------------------------------------------------ WhatsApp webhook (statuses + STOP) */
exports.whatsappWebhook = onRequest({ secrets: [WA_APP_SECRET, WA_VERIFY_TOKEN, WA_TOKEN] }, async (req, res) => {
  if (req.method === 'GET') {
    if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === WA_VERIFY_TOKEN.value()) return res.status(200).send(req.query['hub.challenge']);
    return res.sendStatus(403);
  }
  if (req.method !== 'POST') return res.sendStatus(405);
  const sig = String(req.get('x-hub-signature-256') || '');
  const expected = 'sha256=' + crypto.createHmac('sha256', WA_APP_SECRET.value()).update(req.rawBody).digest('hex');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return res.sendStatus(401);
  try {
    for (const entry of req.body.entry || []) for (const change of entry.changes || []) {
      const v = change.value || {};
      for (const s of v.statuses || []) {
        const idx = await db.doc(`providerIndex/${String(s.id).replace(/\//g, '_')}`).get();
        if (idx.exists) {
          const map = { sent: 'sent', delivered: 'delivered', read: 'delivered', failed: 'failed' };
          await db.doc(`tenants/${idx.data().tenantId}/messages/${idx.data().messageId}`).update({ status: map[s.status] || s.status, statusAt: nowISO(), ...(s.errors ? { error: JSON.stringify(s.errors).slice(0, 300) } : {}) });
        }
      }
      const phoneId = v.metadata && v.metadata.phone_number_id;
      for (const m of v.messages || []) {
        if (!phoneId || m.type !== 'text' || !E.isStopKeyword(m.text && m.text.body)) continue;
        const map = await db.doc(`channelIndex/${phoneId}`).get();
        if (!map.exists) continue;
        const tid = map.data().tenantId;
        const from = E.normalizePhone(m.from);
        const cs = await db.collection(`tenants/${tid}/customers`).where('phone', '==', from).get();
        for (const c of cs.docs) await c.ref.update({ optedOut: true, marketingConsent: false, optedOutAt: nowISO(), optOutChannel: 'whatsapp' });
        // confirmation (CST requires confirming opt-out) — within the 24h window a free-text reply is allowed
        const t = (await db.doc(`tenants/${tid}`).get()).data();
        const lang = /[a-z]/i.test(m.text.body) ? 'en' : 'ar';
        await sendWhatsApp(t, { to: from, body: lang === 'en' ? 'You have been unsubscribed from offers. You will still receive service reminders.' : 'تم إلغاء اشتراكك في العروض. ستستمر رسائل التذكير الخدمية فقط.' }).catch((e) => logger.warn('optout confirm failed', e.message));
        await audit('whatsapp', 'customer.opt_out', `${tid} ${from}`);
      }
    }
  } catch (e) { logger.error('webhook', e); }
  res.sendStatus(200);
});

/* ------------------------------------------------------------------ billing */
async function tenantQuote(tid, planId, cycle, code) {
  need(['monthly', 'yearly'].includes(cycle), 'invalid-argument', 'cycle');
  const [t, plan, s] = await Promise.all([db.doc(`tenants/${tid}`).get(), getPlan(planId), settings()]);
  need(plan.active !== false, 'failed-precondition', 'plan_inactive');
  let promo = null;
  const c = String(code || '').trim().toUpperCase();
  if (c) { const p = await db.doc(`promoCodes/${c}`).get(); promo = p.exists ? { id: p.id, ...p.data() } : null; }
  const paid = await db.collection('payments').where('tenantId', '==', tid).where('status', '==', 'paid').get();
  const ctx = { now: E.todayISO(), country: (t.data() || {}).country || 'SA', settings: s, hasPaidBefore: !paid.empty,
    tenantRedemptions: promo ? paid.docs.filter((d) => d.data().promoCode === promo.code).length : 0 };
  const q = E.quote(plan, cycle, promo, ctx);
  if (c && !promo) q.promoError = 'promo_not_found';
  return { q, plan, tenant: { id: tid, ...t.data() }, settings: s };
}
exports.quote = onCall(async (req) => {
  const u = await requireTenant(req);
  return (await tenantQuote(u.tenantId, req.data.planId, req.data.cycle, req.data.promoCode)).q;
});
exports.checkout = onCall(async (req) => {
  const u = await requireTenant(req);
  const { planId, cycle, promoCode, method } = req.data || {};
  const { q, plan, settings: s } = await tenantQuote(u.tenantId, planId, cycle, promoCode);
  need(!(promoCode && q.promoError), 'failed-precondition', q.promoError || 'promo');
  const methods = s.methods || {};
  if (method === 'bank') {
    need(methods.bank !== false, 'failed-precondition', 'method_disabled');
    const ref = db.collection('payments').doc();
    const pay = { tenantId: u.tenantId, amount: q.total, method: 'bank', status: 'pending', planId, cycle, promoCode: q.promoCode, quote: q, createdAt: nowISO(), ref: 'BT-' + ref.id.slice(0, 8).toUpperCase() };
    await ref.set(pay);
    await audit(u.email, 'payment.bank_requested', `${u.tenantId} ${q.total}`);
    return { status: 'pending', payment: { id: ref.id, ...pay } };
  }
  const map = { card: 'creditcard', applepay: 'applepay', stcpay: 'stcpay' };
  need(map[method] && methods[method] !== false, 'failed-precondition', 'method_disabled');
  return { status: 'redirect', moyasar: { amount: Math.round(q.total * 100), description: `Dayem ${plan.nameEn || plan.id} (${cycle})`, methods: [map[method]],
    metadata: { tenantId: u.tenantId, planId, cycle, promoCode: q.promoCode || '' } } };
});

async function fetchMoyasar(id) {
  const r = await fetch(`https://api.moyasar.com/v1/payments/${encodeURIComponent(id)}`, { headers: { Authorization: 'Basic ' + Buffer.from(MOYASAR_SECRET_KEY.value() + ':').toString('base64') } });
  need(r.ok, 'not-found', 'payment_not_found');
  return r.json();
}
/** Verify a Moyasar payment and, exactly once, activate plan + issue invoice. */
async function processMoyasarPayment(p, expectTenant) {
  if (p.status !== 'paid') return { status: p.status || 'failed' };
  const md = p.metadata || {};
  need(md.tenantId && (!expectTenant || md.tenantId === expectTenant), 'permission-denied', 'forbidden');
  need(p.currency === 'SAR', 'failed-precondition', 'currency');
  const lockRef = db.doc(`payments/moyasar_${p.id}`);
  const existing = await lockRef.get();
  if (existing.exists && existing.data().status === 'paid') return { status: 'paid', invoiceId: existing.data().invoiceId };
  const { q, plan, tenant, settings: s } = await tenantQuote(md.tenantId, md.planId, md.cycle, md.promoCode);
  if (Math.round(q.total * 100) !== Number(p.amount)) {
    await lockRef.set({ tenantId: md.tenantId, amount: p.amount / 100, method: 'card', status: 'review', ref: p.id, note: 'amount_mismatch', createdAt: nowISO() }, { merge: true });
    await audit('moyasar', 'payment.review', `${p.id} amount mismatch`);
    return { status: 'review' };
  }
  const inv = await issueInvoiceAndActivate({ tenant, plan, cycle: md.cycle, q, method: (p.source && p.source.type) || 'card', settings: s, paymentRef: lockRef, paymentData: { tenantId: md.tenantId, amount: q.total, method: (p.source && p.source.type) || 'card', status: 'paid', planId: plan.id, cycle: md.cycle, promoCode: q.promoCode || null, ref: p.id, createdAt: nowISO() } });
  return { status: 'paid', invoiceId: inv.id };
}
exports.confirmMoyasarPayment = onCall({ secrets: PAY_SECRETS }, async (req) => {
  const u = await requireTenant(req);
  return processMoyasarPayment(await fetchMoyasar(String(req.data.paymentId || '')), u.tenantId);
});
exports.moyasarWebhook = onRequest({ secrets: [MOYASAR_SECRET_KEY, MOYASAR_WEBHOOK_SECRET] }, async (req, res) => {
  if (req.method !== 'POST') return res.sendStatus(405);
  const b = req.body || {};
  const tok = String(b.secret_token || ''), exp = MOYASAR_WEBHOOK_SECRET.value();
  if (tok.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(exp))) return res.sendStatus(401);
  try {
    if (b.type === 'payment_paid' && b.data && b.data.id) await processMoyasarPayment(await fetchMoyasar(b.data.id), null); // re-fetch: never trust webhook body amounts
  } catch (e) { logger.error('moyasar webhook', e); return res.sendStatus(500); }
  res.sendStatus(200);
});

/**
 * Transaction: sequential invoice number, invoice doc, payment doc, plan activation, promo redemption.
 */
async function issueInvoiceAndActivate(o) {
  const { tenant, plan, cycle, q, method, settings: s } = o;
  const invRef = db.collection('invoices').doc();
  const counterRef = db.doc('counters/invoice');
  const tRef = db.doc(`tenants/${tenant.id}`);
  let invoice;
  await db.runTransaction(async (tx) => {
    const [c, tSnap, pSnap] = await Promise.all([tx.get(counterRef), tx.get(tRef), o.paymentRef ? tx.get(o.paymentRef) : null]);
    if (pSnap && pSnap.exists && pSnap.data().status === 'paid') { invoice = { id: pSnap.data().invoiceId }; return; }
    const seq = (c.exists ? c.data().seq : 0) + 1;
    const t = tSnap.data();
    const ts = nowISO();
    const pr = t.profile || {};
    const buyer = { name: pr.name || t.name, nameEn: pr.nameEn || '', vatNumber: pr.vatNumber || '', cr: pr.cr || '', address: [pr.address, pr.city].filter(Boolean).join('، '), country: t.country || 'SA' };
    invoice = {
      id: invRef.id, number: E.invoiceNumber(s.invoicePrefix || 'DYM', ts.slice(0, 4), seq), seq, type: 'invoice', kind: E.invoiceKind(buyer), tenantId: tenant.id, issuedAt: ts, supplyDate: ts.slice(0, 10),
      seller: { name: s.sellerName, nameEn: s.sellerNameEn || '', vatNumber: s.sellerVat, cr: s.sellerCr || '', address: s.sellerAddress || '', addressEn: s.sellerAddressEn || '' }, buyer,
      lines: [{ desc: `اشتراك منصة دايم — باقة ${plan.name} (${cycle === 'yearly' ? 'سنوي' : 'شهري'})`, descEn: `Dayem platform — ${plan.nameEn || plan.id} plan (${cycle})`, qty: 1, unit: q.base, discount: q.discount, net: q.net, vatRate: q.vatRate, vat: q.vat, total: q.total }],
      subtotal: q.base, discount: q.discount, net: q.net, vatRate: q.vatRate, vat: q.vat, total: q.total, currency: 'SAR', promoCode: q.promoCode || null, method, status: 'paid'
    };
    invoice.qr = E.zatcaTLV(invoice.seller.name, invoice.seller.vatNumber, invoice.issuedAt, invoice.total, invoice.vat);
    tx.set(counterRef, { seq }, { merge: true });
    tx.set(invRef, invoice);
    const today = E.todayISO();
    const start = t.status === 'active' && t.plan === plan.id && t.paidUntil && t.paidUntil > today ? t.paidUntil : today;
    tx.update(tRef, { plan: plan.id, cycle, status: 'active', trialEnds: '', paidUntil: E.planPeriodEnd(start, cycle) });
    if (o.paymentRef) tx.set(o.paymentRef, { ...(o.paymentData || {}), status: 'paid', invoiceId: invRef.id, paidAt: ts }, { merge: true });
    if (q.promoCode) tx.update(db.doc(`promoCodes/${q.promoCode}`), { redemptions: FieldValue.increment(1) });
  });
  await audit('billing', 'invoice.issued', `${tenant.id} ${invoice.number || invoice.id}`);
  return invoice;
}

/* ------------------------------------------------------------------ PDPL */
exports.eraseCustomer = onCall(async (req) => {
  const u = await requireTenant(req);
  const cid = String(req.data.customerId || '');
  need(cid, 'invalid-argument');
  const base = `tenants/${u.tenantId}`;
  const refs = [db.doc(`${base}/customers/${cid}`)];
  for (const col of ['contracts', 'messages']) (await db.collection(`${base}/${col}`).where('customerId', '==', cid).get()).docs.forEach((d) => refs.push(d.ref));
  for (let i = 0; i < refs.length; i += 400) { const b = db.batch(); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
  await audit(u.email, 'customer.erase', `${u.tenantId}/${cid} (${refs.length} docs)`);
  return { deleted: refs.length };
});
exports.exportTenantData = onCall(async (req) => {
  const u = await requireTenant(req);
  const t = (await db.doc(`tenants/${u.tenantId}`).get()).data();
  const data = await loadTenantData(u.tenantId, TENANT_COLS);
  const invoices = snapList(await db.collection('invoices').where('tenantId', '==', u.tenantId).get());
  return { exportedAt: nowISO(), tenant: t, ...data, invoices };
});

/* ------------------------------------------------------------------ admin */
const ADMIN_COLS = { plans: true, promoCodes: true };
exports.adminSave = onCall(async (req) => {
  const u = await requireAdmin(req);
  const { col, obj } = req.data || {};
  need(ADMIN_COLS[col] && obj, 'invalid-argument');
  let id;
  if (col === 'promoCodes') {
    obj.code = String(obj.code || '').trim().toUpperCase();
    need(/^[A-Z0-9_-]{3,30}$/.test(obj.code), 'invalid-argument', 'code');
    id = obj.code;
    if (!obj.id) { const ex = await db.doc(`promoCodes/${id}`).get(); need(!ex.exists, 'already-exists', 'duplicate_code'); obj.redemptions = 0; }
    else delete obj.redemptions; // never overwrite the live counter from the client
  } else {
    id = String(obj.id || '');
    need(/^[a-z0-9-]{2,30}$/.test(id), 'invalid-argument', 'id');
    ['priceMonthly', 'priceYearly', 'customerLimit', 'messageQuota', 'order'].forEach((k) => { obj[k] = Number(obj[k]) || 0; });
  }
  delete obj.id;
  await db.doc(`${col}/${id}`).set(obj, { merge: true });
  await audit(u.email, `${col}.save`, id);
  return { id };
});
exports.adminRemove = onCall(async (req) => {
  const u = await requireAdmin(req);
  const { col, id } = req.data || {};
  need(ADMIN_COLS[col] && id, 'invalid-argument');
  await db.doc(`${col}/${id}`).delete();
  await audit(u.email, `${col}.delete`, id);
  return { ok: true };
});
exports.adminUpdateTenant = onCall(async (req) => {
  const u = await requireAdmin(req);
  const { tenantId, patch } = req.data || {};
  need(tenantId && patch, 'invalid-argument');
  const allowed = {};
  ['status', 'plan', 'cycle', 'paidUntil', 'trialEnds'].forEach((k) => { if (patch[k] != null) allowed[k] = patch[k]; });
  const tRef = db.doc(`tenants/${tenantId}`);
  if (patch.channels) {
    const ch = { waPhoneNumberId: String(patch.channels.waPhoneNumberId || ''), smsSender: String(patch.channels.smsSender || ''), smsSenderPromo: String(patch.channels.smsSenderPromo || '') };
    const old = ((await tRef.get()).data() || {}).channels || {};
    if (old.waPhoneNumberId && old.waPhoneNumberId !== ch.waPhoneNumberId) await db.doc(`channelIndex/${old.waPhoneNumberId}`).delete();
    if (ch.waPhoneNumberId) await db.doc(`channelIndex/${ch.waPhoneNumberId}`).set({ tenantId });
    allowed.channels = ch;
  }
  await tRef.update(allowed);
  await audit(u.email, 'tenant.admin_update', `${tenantId} ${JSON.stringify(allowed)}`);
  return { ok: true };
});
exports.adminMarkPaid = onCall(async (req) => {
  const u = await requireAdmin(req);
  const pRef = db.doc(`payments/${String(req.data.paymentId || '')}`);
  const p = await pRef.get();
  need(p.exists && p.data().status === 'pending', 'failed-precondition', 'not_found');
  const pd = p.data();
  const [tSnap, plan, s] = await Promise.all([db.doc(`tenants/${pd.tenantId}`).get(), getPlan(pd.planId), settings()]);
  const inv = await issueInvoiceAndActivate({ tenant: { id: pd.tenantId, ...tSnap.data() }, plan, cycle: pd.cycle, q: pd.quote, method: 'bank', settings: s, paymentRef: pRef, paymentData: {} });
  await audit(u.email, 'payment.bank_confirmed', `${pd.tenantId} ${inv.number}`);
  return inv;
});
exports.adminCreditNote = onCall(async (req) => {
  const u = await requireAdmin(req);
  const reason = String(req.data.reason || '').slice(0, 300);
  need(reason, 'invalid-argument', 'required');
  const oRef = db.doc(`invoices/${String(req.data.invoiceId || '')}`);
  const cnRef = db.collection('invoices').doc();
  let cn;
  await db.runTransaction(async (tx) => {
    const [o, c] = await Promise.all([tx.get(oRef), tx.get(db.doc('counters/invoice'))]);
    need(o.exists && o.data().type === 'invoice' && !o.data().creditedBy, 'failed-precondition', 'not_found');
    const s = (await tx.get(db.doc('settings/platform'))).data() || {};
    const seq = (c.exists ? c.data().seq : 0) + 1, ts = nowISO(), od = o.data();
    cn = { ...od, id: cnRef.id, type: 'credit', seq, number: E.invoiceNumber((s.invoicePrefix || 'DYM') + '-CN', ts.slice(0, 4), seq), issuedAt: ts, refInvoice: od.number, reason, status: 'issued' };
    cn.qr = E.zatcaTLV(cn.seller.name, cn.seller.vatNumber, cn.issuedAt, cn.total, cn.vat);
    tx.set(db.doc('counters/invoice'), { seq }, { merge: true });
    tx.set(cnRef, cn);
    tx.update(oRef, { creditedBy: cn.number });
  });
  await audit(u.email, 'invoice.credit_note', `${cn.refInvoice} → ${cn.number}`);
  return cn;
});
exports.adminSaveSettings = onCall(async (req) => {
  const u = await requireAdmin(req);
  const s = req.data.settings || {};
  need(E.isValidSaudiVAT(s.sellerVat), 'invalid-argument', 'invalid_vat');
  await db.doc('settings/platform').set(s, { merge: true });
  await db.doc('settings/public').set({ methods: s.methods || {}, bankName: s.bankName || '', iban: s.iban || '', vatRates: s.vatRates || { SA: 15 } }, { merge: true });
  await audit(u.email, 'settings.save', '');
  return { ok: true };
});
