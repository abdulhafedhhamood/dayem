/* Dayem data layer — same API for demo (browser storage) and Firebase */
(function () {
  'use strict';
  var E = window.DayemEngine, CFG = window.DAYEM_CONFIG || { mode: 'demo' };
  var KEY = 'dayem_demo_v1';
  var TENANT_COLS = ['customers', 'contracts', 'rules', 'templates', 'offers', 'campaigns', 'messages'];

  function uid(p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function nowISO() { return new Date().toISOString(); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function err(code) { var e = new Error(code); e.code = code; return e; }

  /* =====================================================================
   * DEMO BACKEND (localStorage, with in-memory fallback)
   * ===================================================================== */
  var mem = null;
  function load() {
    if (mem) return mem;
    try { var raw = localStorage.getItem(KEY); if (raw) mem = JSON.parse(raw); } catch (e) { mem = null; }
    if (!mem || mem.version !== 1) { mem = seed(); save(); }
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* private mode: keep in memory */ } }

  function seed() {
    var today = E.todayISO(), d = function (n) { return E.addDaysISO(today, n); };
    var plans = [
      { id: 'starter', name: 'الأساسية', nameEn: 'Starter', priceMonthly: 149, priceYearly: 1490, customerLimit: 1000, messageQuota: 500, popular: false, active: true, order: 1,
        features: 'حتى 1,000 عميل|500 رسالة شهرياً|تذكيرات واتساب وSMS|فواتير ضريبية', featuresEn: 'Up to 1,000 customers|500 messages / month|WhatsApp & SMS reminders|ZATCA tax invoices' },
      { id: 'growth', name: 'النمو', nameEn: 'Growth', priceMonthly: 349, priceYearly: 3490, customerLimit: 5000, messageQuota: 2500, popular: true, active: true, order: 2,
        features: 'حتى 5,000 عميل|2,500 رسالة شهرياً|حملات وعروض وأكواد خصم|تقارير التجديد', featuresEn: 'Up to 5,000 customers|2,500 messages / month|Campaigns, offers & codes|Renewal reports' },
      { id: 'business', name: 'الأعمال', nameEn: 'Business', priceMonthly: 799, priceYearly: 7990, customerLimit: 25000, messageQuota: 10000, popular: false, active: true, order: 3,
        features: 'حتى 25,000 عميل|10,000 رسالة شهرياً|أولوية الدعم|ربط API', featuresEn: 'Up to 25,000 customers|10,000 messages / month|Priority support|API access' }
    ];
    var promoCodes = [
      { id: 'LAUNCH30', code: 'LAUNCH30', type: 'percent', value: 30, cycles: 'any', plans: [], startsAt: d(-30), expiresAt: d(90), maxRedemptions: 200, redemptions: 12, perTenant: 1, firstPaymentOnly: true, active: true },
      { id: 'YEAR100', code: 'YEAR100', type: 'fixed', value: 100, cycles: 'yearly', plans: [], startsAt: '', expiresAt: d(180), maxRedemptions: 0, redemptions: 3, perTenant: 1, firstPaymentOnly: false, active: true }
    ];
    var settings = {
      sellerName: 'اسم شركتك القانوني', sellerNameEn: 'Your Company Legal Name', sellerVat: '300000000000003', sellerCr: '0000000000',
      sellerAddress: 'الرياض، المملكة العربية السعودية', sellerAddressEn: 'Riyadh, Saudi Arabia', invoicePrefix: 'DYM',
      vatRates: { SA: 15, 'default': 15 }, bankName: 'اسم البنك', iban: 'SA0000000000000000000000',
      methods: { card: true, applepay: true, stcpay: true, bank: true }
    };
    var names = ['محمد العتيبي', 'سارة القحطاني', 'عبدالله الشهري', 'نورة الدوسري', 'خالد الزهراني', 'Ahmed Khan', 'ريم الغامدي', 'فيصل الحربي', 'لمى السبيعي', 'John Miller', 'تركي المطيري', 'هند العنزي'];
    var items = [['تأمين مركبة شامل', 'vehicle'], ['تأمين طبي عائلي', 'health'], ['تأمين ضد الغير', 'vehicle'], ['تأمين منزل', 'insurance']];
    var ends = [3, 9, 14, 14, 21, 30, 45, -5, 60, 2, 120, 28];
    var customers = [], contracts = [];
    names.forEach(function (n, i) {
      var cid = 'cus_demo' + i;
      customers.push({ id: cid, name: n, phone: '05' + String(50000000 + i * 1234567).slice(0, 8), email: '', lang: /[a-z]/i.test(n) ? 'en' : 'ar',
        tags: i % 3 === 0 ? ['VIP'] : ['أفراد'], marketingConsent: i % 4 !== 1, consentSource: 'نموذج الاشتراك', consentDate: d(-200), optedOut: i === 5, createdAt: nowISO() });
      var it = items[i % items.length];
      contracts.push({ id: 'con_demo' + i, customerId: cid, item: it[0], category: it[1], number: 'POL-' + (24000 + i * 37), startDate: E.addDaysISO(d(ends[i]), -365), endDate: d(ends[i]), amount: 1200 + i * 150, status: ends[i] < 0 ? 'active' : 'active', createdAt: nowISO() });
    });
    contracts[10].status = 'renewed';
    var templates = [
      { id: 'tpl_ar', name: 'تذكير تجديد (عربي)', kind: 'service', channel: 'whatsapp', lang: 'ar', waTemplateName: 'renewal_reminder_ar',
        body: 'مرحباً {{name}} 👋\nنذكّرك بأن {{item}} رقم {{number}} لدى {{business}} ينتهي بتاريخ {{expiry}} (بعد {{days}} يوم).\nجدّد الآن بسهولة: {{renew_link}}' },
      { id: 'tpl_en', name: 'Renewal reminder (EN)', kind: 'service', channel: 'whatsapp', lang: 'en', waTemplateName: 'renewal_reminder_en',
        body: 'Hello {{name}},\nYour {{item}} ({{number}}) with {{business}} expires on {{expiry}} — in {{days}} days.\nRenew here: {{renew_link}}' },
      { id: 'tpl_promo', name: 'عرض تجديد خاص', kind: 'promo', channel: 'whatsapp', lang: 'ar', waTemplateName: 'renewal_offer_ar',
        body: 'عزيزنا {{name}}، لأنك من عملائنا المميزين 🎁\n{{offer}} — استخدم الكود {{offer_code}} عند التجديد.\n{{renew_link}}' }
    ];
    var rules = [
      { id: 'rule30', name: 'قبل 30 يوم', category: 'all', daysBefore: 30, channel: 'whatsapp', templateId: 'tpl_ar', offerId: '', active: true },
      { id: 'rule14', name: 'قبل أسبوعين + عرض', category: 'all', daysBefore: 14, channel: 'whatsapp', templateId: 'tpl_promo', offerId: 'off1', active: true },
      { id: 'rule3', name: 'تذكير أخير SMS', category: 'all', daysBefore: 3, channel: 'sms', templateId: 'tpl_ar', offerId: '', active: true }
    ];
    var offers = [{ id: 'off1', code: 'RENEW10', title: 'خصم 10% على التجديد المبكر', discount: '10%', validUntil: d(60), active: true }];
    var campaigns = [{ id: 'camp1', name: 'عرض اليوم الوطني', templateId: 'tpl_promo', offerId: 'off1', tag: 'all', channel: 'whatsapp', status: 'draft', scheduledAt: '', createdAt: nowISO() }];
    var tid = 'ten_demo';
    var tenants = {};
    tenants[tid] = { id: tid, name: 'شركة الأمان للتأمين', plan: 'growth', cycle: 'monthly', status: 'active', paidUntil: d(18), trialEnds: '', createdAt: nowISO(), country: 'SA',
      profile: { name: 'شركة الأمان للتأمين', nameEn: 'Al Aman Insurance Co.', vatNumber: '310122393500003', cr: '1010123456', address: 'طريق الملك فهد، الرياض', city: 'الرياض', country: 'SA', email: 'info@alaman.example', phone: '0112345678' },
      settings: { waNumber: '966500000000', smsSender: 'ALAMAN', smsSenderPromo: 'ALAMAN-AD', quietStart: 20, quietEnd: 9, renewLink: 'https://alaman.example/renew', timezone: 'Asia/Riyadh' },
      usage: {}, data: { customers: customers, contracts: contracts, rules: rules, templates: templates, offers: offers, campaigns: campaigns, messages: [] } };
    // a few other businesses for the admin panel
    [['عيادات بسمة لطب الأسنان', 'starter', 'active', 'SA'], ['نادي القوة الرياضي', 'growth', 'trial', 'SA'], ['Gulf Rent-A-Car', 'business', 'active', 'AE'], ['مدارس الرواد الأهلية', 'starter', 'suspended', 'SA']].forEach(function (x, i) {
      var id = 'ten_x' + i;
      tenants[id] = { id: id, name: x[0], plan: x[1], cycle: i % 2 ? 'yearly' : 'monthly', status: x[2], paidUntil: d(10 + i * 40), trialEnds: x[2] === 'trial' ? d(9) : '', createdAt: nowISO(), country: x[3],
        profile: { name: x[0], nameEn: x[0], vatNumber: i === 0 ? '311111111100003' : '', country: x[3] }, settings: { quietStart: 20, quietEnd: 9 }, usage: {}, data: { customers: [], contracts: [], rules: [], templates: [], offers: [], campaigns: [], messages: [] } };
    });
    var db = { version: 1, tenants: tenants, plans: plans, promoCodes: promoCodes, settings: settings, invoices: [], payments: [], audit: [], counters: { invoice: 0 },
      users: [{ uid: 'u_owner', email: 'demo@dayem.app', tenantId: tid, role: 'owner' }, { uid: 'u_admin', email: 'admin@dayem.app', role: 'admin' }], session: null };
    mem = db;
    // historical paid invoices so dashboards have data
    ['ten_x0', 'ten_x2', tid].forEach(function (t, i) {
      var tn = db.tenants[t], plan = plans.filter(function (p) { return p.id === tn.plan; })[0];
      demoIssueInvoice(db, tn, plan, tn.cycle, E.quote(plan, tn.cycle, null, { country: tn.country, settings: settings }), 'card', null, d(-20 + i));
    });
    return db;
  }

  function demoIssueInvoice(db, tenant, plan, cycle, q, method, promo, dateISO) {
    db.counters.invoice += 1;
    var s = db.settings, ts = (dateISO ? dateISO + 'T09:00:00Z' : nowISO()).replace(/\.\d{3}Z$/, 'Z');
    var buyer = { name: tenant.profile.name || tenant.name, nameEn: tenant.profile.nameEn || '', vatNumber: tenant.profile.vatNumber || '', cr: tenant.profile.cr || '', address: tenant.profile.address || '', country: tenant.country || 'SA' };
    var inv = {
      id: uid('inv'), number: E.invoiceNumber(s.invoicePrefix, ts.slice(0, 4), db.counters.invoice), type: 'invoice', kind: E.invoiceKind(buyer), tenantId: tenant.id,
      issuedAt: ts, supplyDate: ts.slice(0, 10), seller: { name: s.sellerName, nameEn: s.sellerNameEn, vatNumber: s.sellerVat, cr: s.sellerCr, address: s.sellerAddress, addressEn: s.sellerAddressEn },
      buyer: buyer, lines: [{ desc: 'اشتراك منصة دايم — باقة ' + plan.name + ' (' + (cycle === 'yearly' ? 'سنوي' : 'شهري') + ')', descEn: 'Dayem platform — ' + plan.nameEn + ' plan (' + cycle + ')', qty: 1, unit: q.base, discount: q.discount, net: q.net, vatRate: q.vatRate, vat: q.vat, total: q.total }],
      subtotal: q.base, discount: q.discount, net: q.net, vatRate: q.vatRate, vat: q.vat, total: q.total, currency: 'SAR', promoCode: q.promoCode || null, method: method, status: 'paid'
    };
    inv.qr = E.zatcaTLV(inv.seller.name, inv.seller.vatNumber, inv.issuedAt, inv.total, inv.vat);
    db.invoices.unshift(inv);
    db.payments.unshift({ id: uid('pay'), tenantId: tenant.id, invoiceId: inv.id, amount: q.total, method: method, status: 'paid', planId: plan.id, cycle: cycle, createdAt: ts, ref: 'DEMO-' + db.counters.invoice });
    return inv;
  }

  function audit(db, action, details) {
    var s = db.session || {};
    db.audit.unshift({ id: uid('aud'), at: nowISO(), actor: s.email || 'system', action: action, details: details || '' });
    if (db.audit.length > 500) db.audit.length = 500;
  }

  function T(db) { var s = db.session; if (!s || !s.tenantId) throw err('not_signed_in'); var t = db.tenants[s.tenantId]; if (!t) throw err('no_tenant'); return t; }
  function planOf(db, id) { return db.plans.filter(function (p) { return p.id === id; })[0]; }
  function quotaOf(db, t) {
    if (t.status === 'suspended') return 0;
    var p = planOf(db, t.plan); return p ? Number(p.messageQuota) : 100;
  }
  function usedThisMonth(t) { return Number((t.usage || {})[E.monthKey(E.todayISO())] || 0); }

  function demoSend(db, t, msgs) {
    var mk = E.monthKey(E.todayISO());
    t.usage = t.usage || {};
    msgs.forEach(function (m) {
      if (t.data.messages.some(function (x) { return x.key === m.key; })) return;
      m.id = uid('msg'); m.createdAt = nowISO(); m.status = 'sent'; m.simulated = true;
      t.data.messages.unshift(m);
      t.usage[mk] = (t.usage[mk] || 0) + 1;
    });
    if (t.data.messages.length > 2000) t.data.messages.length = 2000;
  }

  var Demo = {
    mode: 'demo',
    init: function () { load(); return Promise.resolve(); },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} mem = null; load(); return Promise.resolve(); },
    session: function () { var db = load(); return Promise.resolve(db.session ? clone(db.session) : null); },
    demoLogin: function (role) {
      var db = load(), u = db.users.filter(function (x) { return x.role === (role === 'admin' ? 'admin' : 'owner'); })[0];
      db.session = { uid: u.uid, email: u.email, role: u.role, tenantId: u.tenantId || null }; save(); return Promise.resolve(clone(db.session));
    },
    signIn: function (email) {
      var db = load(), u = db.users.filter(function (x) { return x.email.toLowerCase() === String(email).toLowerCase(); })[0];
      if (!u) return Promise.reject(err('auth/invalid-credential'));
      db.session = { uid: u.uid, email: u.email, role: u.role, tenantId: u.tenantId || null }; save(); return Promise.resolve(clone(db.session));
    },
    signUp: function (o) {
      var db = load();
      if (db.users.some(function (x) { return x.email.toLowerCase() === o.email.toLowerCase(); })) return Promise.reject(err('auth/email-already-in-use'));
      var tid = uid('ten'), u = { uid: uid('u'), email: o.email, tenantId: tid, role: 'owner' };
      db.tenants[tid] = { id: tid, name: o.businessName, plan: 'starter', cycle: 'monthly', status: 'trial', trialEnds: E.addDaysISO(E.todayISO(), 14), paidUntil: '', createdAt: nowISO(), country: o.country || 'SA',
        profile: { name: o.businessName, nameEn: '', phone: o.phone || '', email: o.email, country: o.country || 'SA' }, settings: { quietStart: 20, quietEnd: 9, timezone: 'Asia/Riyadh' }, usage: {},
        data: { customers: [], contracts: [], rules: [], templates: clone(load().tenants.ten_demo ? load().tenants.ten_demo.data.templates : []), offers: [], campaigns: [], messages: [] } };
      db.users.push(u); db.session = { uid: u.uid, email: u.email, role: 'owner', tenantId: tid };
      audit(db, 'tenant.signup', o.businessName); save(); return Promise.resolve(clone(db.session));
    },
    signOut: function () { var db = load(); db.session = null; save(); return Promise.resolve(); },
    // Demo: Google/Apple sign-in is simulated as the demo business owner (or demo admin on admin.html)
    socialSignIn: function (provider, asAdmin) { return this.demoLogin(asAdmin ? 'admin' : 'owner'); },
    completeOnboarding: function (o) {
      var db = load(), s = db.session || {};
      if (!s.email) return Promise.reject(err('not_signed_in'));
      db.users = db.users.filter(function (u) { return !(u.email === s.email && !u.tenantId); }); // replace the tenant-less social user
      return this.signUp({ email: s.email, businessName: o.businessName, phone: o.phone, country: o.country });
    },

    getTenant: function () { var t = T(load()); var c = clone(t); delete c.data; return Promise.resolve(c); },
    updateTenant: function (patch) {
      var db = load(), t = T(db);
      if (patch.profile) t.profile = Object.assign({}, t.profile, patch.profile);
      if (patch.settings) t.settings = Object.assign({}, t.settings, patch.settings);
      if (patch.profile && patch.profile.name) t.name = patch.profile.name;
      audit(db, 'tenant.update', t.name); save(); return Promise.resolve();
    },
    list: function (col) { return Promise.resolve(clone(T(load()).data[col] || [])); },
    add: function (col, obj) {
      var db = load(), t = T(db);
      if (col === 'customers') {
        var p = planOf(db, t.plan), lim = p ? p.customerLimit : 1000;
        if (t.data.customers.length >= lim) return Promise.reject(err('limit_customers'));
      }
      var o = Object.assign({}, obj, { id: uid(col.slice(0, 3)), createdAt: nowISO() });
      t.data[col].unshift(o); save(); return Promise.resolve(clone(o));
    },
    addMany: function (col, arr) {
      var db = load(), t = T(db), p = planOf(db, t.plan), lim = p ? p.customerLimit : 1000, n = 0;
      arr.forEach(function (obj) { if (col === 'customers' && t.data.customers.length >= lim) return; t.data[col].unshift(Object.assign({}, obj, { id: uid(col.slice(0, 3)), createdAt: nowISO() })); n++; });
      save(); return Promise.resolve(n);
    },
    update: function (col, id, patch) {
      var db = load(), arr = T(db).data[col], i = arr.findIndex(function (x) { return x.id === id; });
      if (i < 0) return Promise.reject(err('not_found'));
      arr[i] = Object.assign({}, arr[i], patch, { id: id, updatedAt: nowISO() }); save(); return Promise.resolve(clone(arr[i]));
    },
    remove: function (col, id) {
      var db = load(), t = T(db);
      t.data[col] = t.data[col].filter(function (x) { return x.id !== id; });
      if (col === 'customers') { // PDPL erasure: remove linked records
        t.data.contracts = t.data.contracts.filter(function (x) { return x.customerId !== id; });
        t.data.messages = t.data.messages.filter(function (x) { return x.customerId !== id; });
      }
      save(); return Promise.resolve();
    },
    plans: function () { return Promise.resolve(clone(load().plans.filter(function (p) { return p.active; }).sort(function (a, b) { return a.order - b.order; }))); },
    publicSettings: function () { var s = load().settings; return Promise.resolve({ methods: s.methods, bankName: s.bankName, iban: s.iban, vatRates: s.vatRates }); },

    /* actions */
    runReminders: function () {
      var db = load(), t = T(db), now = new Date(), tz = (t.settings && t.settings.timezone) || E.TZ;
      var sentKeys = {}; t.data.messages.forEach(function (m) { sentKeys[m.key.replace(/_(whatsapp|sms)$/, '')] = 1; sentKeys[m.key] = 1; });
      var r = E.computeDueReminders({ today: E.todayISO(now, tz), hour: E.hourIn(now, tz), tenant: t, customers: t.data.customers, contracts: t.data.contracts, rules: t.data.rules,
        templates: t.data.templates, offers: t.data.offers, sentKeys: sentKeys, usedThisMonth: usedThisMonth(t), quota: quotaOf(db, t) });
      demoSend(db, t, r.due); audit(db, 'reminders.run', r.due.length + ' sent'); save();
      return Promise.resolve({ created: r.due.length, skipped: r.skipped });
    },
    sendCampaign: function (id) {
      var db = load(), t = T(db), c = t.data.campaigns.filter(function (x) { return x.id === id; })[0];
      if (!c) return Promise.reject(err('not_found'));
      var now = new Date(), tz = (t.settings && t.settings.timezone) || E.TZ, st = t.settings || {};
      if (E.isQuietHour(E.hourIn(now, tz), st.quietStart != null ? st.quietStart : 20, st.quietEnd != null ? st.quietEnd : 9)) return Promise.reject(err('r_quiet_hours'));
      var tpl = t.data.templates.filter(function (x) { return x.id === c.templateId; })[0];
      var offer = t.data.offers.filter(function (x) { return x.id === c.offerId; })[0];
      var r = E.computeCampaign({ campaign: c, template: tpl ? Object.assign({}, tpl, { kind: 'promo' }) : null, offer: offer, tenant: t, customers: t.data.customers, hour: E.hourIn(now, tz), usedThisMonth: usedThisMonth(t), quota: quotaOf(db, t) });
      demoSend(db, t, r.due); c.status = 'sent'; c.sentAt = nowISO(); c.stats = { sent: r.due.length, skipped: r.skipped.length };
      audit(db, 'campaign.send', c.name); save();
      return Promise.resolve({ created: r.due.length, skipped: r.skipped });
    },
    quote: function (planId, cycle, code) {
      var db = load(), t = T(db), plan = planOf(db, planId);
      if (!plan) return Promise.reject(err('not_found'));
      var promo = code ? db.promoCodes.filter(function (p) { return p.code.toUpperCase() === String(code).trim().toUpperCase(); })[0] : null;
      var ctx = { now: E.todayISO(), country: t.country, settings: db.settings, hasPaidBefore: db.payments.some(function (p) { return p.tenantId === t.id && p.status === 'paid'; }),
        tenantRedemptions: db.payments.filter(function (p) { return p.tenantId === t.id && p.promoCode && promo && p.promoCode === promo.code; }).length };
      var q = E.quote(plan, cycle, promo, ctx);
      if (code && !promo) q.promoError = 'promo_not_found';
      return Promise.resolve(q);
    },
    checkout: function (o) {
      var self = this;
      return self.quote(o.planId, o.cycle, o.promoCode).then(function (q) {
        if (o.promoCode && q.promoError) throw err(q.promoError);
        var db = load(), t = T(db), plan = planOf(db, o.planId);
        if (o.method === 'bank') {
          var pay = { id: uid('pay'), tenantId: t.id, amount: q.total, method: 'bank', status: 'pending', planId: plan.id, cycle: o.cycle, promoCode: q.promoCode, quote: q, createdAt: nowISO(), ref: 'BT-' + Date.now().toString(36).toUpperCase() };
          db.payments.unshift(pay); audit(db, 'payment.bank_requested', t.name + ' ' + q.total); save();
          return { status: 'pending', payment: clone(pay) };
        }
        var inv = demoIssueInvoice(db, t, plan, o.cycle, q, o.method, null);
        activatePlan(db, t, plan, o.cycle);
        if (q.promoCode) { var pr = db.promoCodes.filter(function (p) { return p.code === q.promoCode; })[0]; if (pr) pr.redemptions = (pr.redemptions || 0) + 1; db.payments[0].promoCode = q.promoCode; }
        audit(db, 'payment.paid', t.name + ' ' + inv.number); save();
        return { status: 'paid', invoice: clone(inv) };
      });
    },
    myInvoices: function () { var db = load(), t = T(db); return Promise.resolve(clone(db.invoices.filter(function (i) { return i.tenantId === t.id; }))); },
    myPayments: function () { var db = load(), t = T(db); return Promise.resolve(clone(db.payments.filter(function (i) { return i.tenantId === t.id; }))); },
    getInvoice: function (id) {
      var db = load(), s = db.session || {}, inv = db.invoices.filter(function (i) { return i.id === id; })[0];
      if (!inv) return Promise.reject(err('not_found'));
      if (s.role !== 'admin' && inv.tenantId !== s.tenantId) return Promise.reject(err('forbidden'));
      return Promise.resolve(clone(inv));
    },
    exportAll: function () { var t = T(load()); return Promise.resolve(clone(t)); },

    /* admin */
    admin: {
      list: function (col) {
        var db = load(); requireAdmin(db);
        if (col === 'tenants') return Promise.resolve(Object.keys(db.tenants).map(function (k) { var x = clone(db.tenants[k]); x.customersCount = x.data.customers.length; x.messagesCount = x.data.messages.length; delete x.data; return x; }));
        return Promise.resolve(clone(db[col] || []));
      },
      save: function (col, obj) {
        var db = load(); requireAdmin(db);
        var arr = db[col], id = obj.id || (col === 'promoCodes' ? String(obj.code).toUpperCase() : uid(col.slice(0, 3)));
        if (col === 'promoCodes') { obj.code = String(obj.code).trim().toUpperCase(); if (!obj.id && arr.some(function (p) { return p.code === obj.code; })) return Promise.reject(err('duplicate_code')); }
        var i = arr.findIndex(function (x) { return x.id === id; });
        var o = Object.assign({}, i >= 0 ? arr[i] : {}, obj, { id: id });
        if (i >= 0) arr[i] = o; else arr.unshift(o);
        audit(db, col + '.save', id); save(); return Promise.resolve(clone(o));
      },
      remove: function (col, id) { var db = load(); requireAdmin(db); db[col] = db[col].filter(function (x) { return x.id !== id; }); audit(db, col + '.delete', id); save(); return Promise.resolve(); },
      updateTenant: function (id, patch) {
        var db = load(); requireAdmin(db); var t = db.tenants[id]; if (!t) return Promise.reject(err('not_found'));
        ['status', 'plan', 'cycle', 'paidUntil', 'trialEnds', 'channels'].forEach(function (k) { if (patch[k] != null) t[k] = patch[k]; });
        audit(db, 'tenant.admin_update', t.name + ' ' + JSON.stringify(patch)); save(); return Promise.resolve();
      },
      markPaid: function (paymentId) {
        var db = load(); requireAdmin(db);
        var p = db.payments.filter(function (x) { return x.id === paymentId; })[0];
        if (!p || p.status !== 'pending') return Promise.reject(err('not_found'));
        var t = db.tenants[p.tenantId], plan = planOf(db, p.planId);
        var inv = demoIssueInvoice(db, t, plan, p.cycle, p.quote, 'bank', null);
        db.payments.shift(); // remove duplicate record created by demoIssueInvoice
        p.status = 'paid'; p.invoiceId = inv.id; p.paidAt = nowISO();
        activatePlan(db, t, plan, p.cycle);
        if (p.promoCode) { var pr = db.promoCodes.filter(function (x) { return x.code === p.promoCode; })[0]; if (pr) pr.redemptions = (pr.redemptions || 0) + 1; }
        audit(db, 'payment.bank_confirmed', t.name + ' ' + inv.number); save(); return Promise.resolve(clone(inv));
      },
      creditNote: function (invoiceId, reason) {
        var db = load(); requireAdmin(db);
        var o = db.invoices.filter(function (x) { return x.id === invoiceId; })[0];
        if (!o || o.type !== 'invoice' || o.creditedBy) return Promise.reject(err('not_found'));
        db.counters.invoice += 1;
        var ts = nowISO().replace(/\.\d{3}Z$/, 'Z');
        var cn = clone(o); cn.id = uid('cn'); cn.type = 'credit'; cn.number = E.invoiceNumber((db.settings.invoicePrefix || 'DYM') + '-CN', ts.slice(0, 4), db.counters.invoice);
        cn.issuedAt = ts; cn.refInvoice = o.number; cn.reason = reason || ''; cn.status = 'issued';
        cn.qr = E.zatcaTLV(cn.seller.name, cn.seller.vatNumber, cn.issuedAt, cn.total, cn.vat);
        o.creditedBy = cn.number; db.invoices.unshift(cn);
        audit(db, 'invoice.credit_note', o.number + ' → ' + cn.number); save(); return Promise.resolve(clone(cn));
      },
      settings: function () { var db = load(); requireAdmin(db); return Promise.resolve(clone(db.settings)); },
      saveSettings: function (s) { var db = load(); requireAdmin(db); db.settings = Object.assign({}, db.settings, s); audit(db, 'settings.save', ''); save(); return Promise.resolve(); }
    }
  };
  function requireAdmin(db) { if (!db.session || db.session.role !== 'admin') throw err('forbidden'); }
  function activatePlan(db, t, plan, cycle) {
    var today = E.todayISO(), start = t.paidUntil && t.paidUntil > today && t.status === 'active' && t.plan === plan.id ? t.paidUntil : today;
    t.plan = plan.id; t.cycle = cycle; t.status = 'active'; t.trialEnds = ''; t.paidUntil = E.planPeriodEnd(start, cycle);
  }

  /* =====================================================================
   * FIREBASE BACKEND
   * ===================================================================== */
  var V = '10.12.2', FB = null, fb = {};
  function fbLoad() {
    if (FB) return FB;
    var base = 'https://www.gstatic.com/firebasejs/' + V + '/';
    FB = Promise.all(['firebase-app', 'firebase-auth', 'firebase-firestore', 'firebase-functions'].map(function (m) { return import(base + m + '.js'); }))
      .then(function (m) {
        fb.app = m[0].initializeApp(CFG.firebase); fb.A = m[1]; fb.F = m[2]; fb.Fn = m[3];
        fb.auth = fb.A.getAuth(fb.app); fb.db = fb.F.getFirestore(fb.app); fb.fns = fb.Fn.getFunctions(fb.app, CFG.functionsRegion || 'me-central2');
        // finish a Google/Apple redirect sign-in if one is in progress
        return fb.A.getRedirectResult(fb.auth).catch(function (e) { fb.redirectError = e; })
          .then(function () { return new Promise(function (res) { var un = fb.A.onAuthStateChanged(fb.auth, function () { un(); res(); }); }); });
      });
    return FB;
  }
  var fsess = null;
  function call(name, data) { return fbLoad().then(function () { return fb.Fn.httpsCallable(fb.fns, name)(data || {}); }).then(function (r) { return r.data; }); }
  function tcol(col) { return fb.F.collection(fb.db, 'tenants', fsess.tenantId, col); }
  function snapList(s) { return s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }); }
  function stripUndef(o) { return JSON.parse(JSON.stringify(o)); }

  var Fire = {
    mode: 'firebase',
    init: function () { return fbLoad(); },
    session: function () {
      return fbLoad().then(function () {
        var u = fb.auth.currentUser; if (!u) { fsess = null; return null; }
        return Promise.all([fb.F.getDoc(fb.F.doc(fb.db, 'users', u.uid)), fb.F.getDoc(fb.F.doc(fb.db, 'admins', u.uid))]).then(function (r) {
          var prof = r[0].exists() ? r[0].data() : {};
          fsess = { uid: u.uid, email: u.email, role: r[1].exists() ? 'admin' : 'owner', tenantId: prof.tenantId || null };
          return fsess;
        });
      });
    },
    signIn: function (email, pw) { return fbLoad().then(function () { return fb.A.signInWithEmailAndPassword(fb.auth, email, pw); }).then(function () { return Fire.session(); }); },
    signUp: function (o) {
      return fbLoad().then(function () { return fb.A.createUserWithEmailAndPassword(fb.auth, o.email, o.password); })
        .then(function () { return call('createTenant', { businessName: o.businessName, phone: o.phone, country: o.country || 'SA' }); })
        .then(function () { return Fire.session(); });
    },
    socialSignIn: function (provider) {
      return fbLoad().then(function () {
        var p;
        if (provider === 'apple') { p = new fb.A.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: window.I18N.lang }); }
        else { p = new fb.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); }
        fb.auth.languageCode = window.I18N.lang;
        return fb.A.signInWithPopup(fb.auth, p).catch(function (e) {
          // popup blocked (common on phones / in-app browsers) → full-page redirect
          if (e && /popup-blocked|operation-not-supported-in-this-environment/.test(e.code || '')) return fb.A.signInWithRedirect(fb.auth, p).then(function () { return null; });
          throw e;
        });
      }).then(function (r) { return r ? Fire.session() : null; });
    },
    completeOnboarding: function (o) { return call('createTenant', { businessName: o.businessName, phone: o.phone, country: o.country || 'SA' }).then(function () { return Fire.session(); }); },
    resetPassword: function (email) { return fbLoad().then(function () { return fb.A.sendPasswordResetEmail(fb.auth, email); }); },
    signOut: function () { return fbLoad().then(function () { return fb.A.signOut(fb.auth); }); },
    getTenant: function () { return fb.F.getDoc(fb.F.doc(fb.db, 'tenants', fsess.tenantId)).then(function (d) { return Object.assign({ id: d.id }, d.data()); }); },
    updateTenant: function (patch) {
      var p = {}; if (patch.profile) Object.keys(patch.profile).forEach(function (k) { p['profile.' + k] = patch.profile[k]; });
      if (patch.settings) Object.keys(patch.settings).forEach(function (k) { p['settings.' + k] = patch.settings[k]; });
      if (patch.profile && patch.profile.name) p.name = patch.profile.name;
      return fb.F.updateDoc(fb.F.doc(fb.db, 'tenants', fsess.tenantId), stripUndef(p));
    },
    list: function (col) {
      var q = col === 'messages' ? fb.F.query(tcol(col), fb.F.orderBy('createdAt', 'desc'), fb.F.limit(500)) : tcol(col);
      return fb.F.getDocs(q).then(snapList).then(function (a) { return a.sort(function (x, y) { return String(y.createdAt || '').localeCompare(String(x.createdAt || '')); }); });
    },
    add: function (col, obj) { var o = stripUndef(Object.assign({}, obj, { createdAt: nowISO() })); return fb.F.addDoc(tcol(col), o).then(function (r) { return Object.assign({ id: r.id }, o); }); },
    addMany: function (col, arr) {
      var chunks = []; for (var i = 0; i < arr.length; i += 400) chunks.push(arr.slice(i, i + 400));
      return chunks.reduce(function (p, ch) { return p.then(function () { var b = fb.F.writeBatch(fb.db); ch.forEach(function (o) { b.set(fb.F.doc(tcol(col)), stripUndef(Object.assign({}, o, { createdAt: nowISO() }))); }); return b.commit(); }); }, Promise.resolve()).then(function () { return arr.length; });
    },
    update: function (col, id, patch) { return fb.F.updateDoc(fb.F.doc(tcol(col), id), stripUndef(Object.assign({}, patch, { updatedAt: nowISO() }))); },
    remove: function (col, id) { return col === 'customers' ? call('eraseCustomer', { customerId: id }) : fb.F.deleteDoc(fb.F.doc(tcol(col), id)); },
    plans: function () { return fbLoad().then(function () { return fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, 'plans'), fb.F.where('active', '==', true))); }).then(snapList).then(function (a) { return a.sort(function (x, y) { return x.order - y.order; }); }); },
    publicSettings: function () { return fbLoad().then(function () { return fb.F.getDoc(fb.F.doc(fb.db, 'settings', 'public')); }).then(function (d) { return d.exists() ? d.data() : {}; }); },
    runReminders: function () { return call('runRemindersNow'); },
    sendCampaign: function (id) { return call('sendCampaign', { campaignId: id }); },
    quote: function (planId, cycle, code) { return call('quote', { planId: planId, cycle: cycle, promoCode: code || '' }); },
    checkout: function (o) { return call('checkout', o); },
    confirmPayment: function (paymentId) { return call('confirmMoyasarPayment', { paymentId: paymentId }); },
    myInvoices: function () { return fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, 'invoices'), fb.F.where('tenantId', '==', fsess.tenantId))).then(snapList).then(sortIssued); },
    myPayments: function () { return fb.F.getDocs(fb.F.query(fb.F.collection(fb.db, 'payments'), fb.F.where('tenantId', '==', fsess.tenantId))).then(snapList); },
    getInvoice: function (id) { return fbLoad().then(function () { return Fire.session(); }).then(function () { return fb.F.getDoc(fb.F.doc(fb.db, 'invoices', id)); }).then(function (d) { if (!d.exists()) throw err('not_found'); return Object.assign({ id: d.id }, d.data()); }); },
    exportAll: function () { return call('exportTenantData'); },
    admin: {
      list: function (col) { return fb.F.getDocs(fb.F.collection(fb.db, col === 'audit' ? 'audit' : col)).then(snapList).then(function (a) { return col === 'invoices' ? sortIssued(a) : a; }); },
      save: function (col, obj) { return call('adminSave', { col: col, obj: obj }); },
      remove: function (col, id) { return call('adminRemove', { col: col, id: id }); },
      updateTenant: function (id, patch) { return call('adminUpdateTenant', { tenantId: id, patch: patch }); },
      markPaid: function (paymentId) { return call('adminMarkPaid', { paymentId: paymentId }); },
      creditNote: function (invoiceId, reason) { return call('adminCreditNote', { invoiceId: invoiceId, reason: reason }); },
      settings: function () { return fb.F.getDoc(fb.F.doc(fb.db, 'settings', 'platform')).then(function (d) { return d.exists() ? d.data() : {}; }); },
      saveSettings: function (s) { return call('adminSaveSettings', { settings: s }); }
    }
  };
  function sortIssued(a) { return a.sort(function (x, y) { return String(y.issuedAt || '').localeCompare(String(x.issuedAt || '')); }); }

  var useFirebase = CFG.mode === 'firebase' && CFG.firebase && CFG.firebase.apiKey;
  window.Store = useFirebase ? Fire : Demo;
  window.Store.TENANT_COLS = TENANT_COLS;
})();
