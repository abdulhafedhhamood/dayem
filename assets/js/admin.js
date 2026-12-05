/* Dayem — platform admin panel */
(function () {
  'use strict';
  var S = window.Store, E = window.DayemEngine, U = window.UI, esc = U.esc, $ = U.$, $$ = U.$$, A = S.admin;
  var t = function (k, v) { return window.I18N.t(k, v); };
  var ar = function () { return window.I18N.lang === 'ar'; };
  var session = null, plans = [];
  var NAV = [
    { id: 'overview', label: 'nav_overview', icon: 'dashboard' }, { id: 'tenants', label: 'nav_tenants', icon: 'tenants' },
    { id: 'plans', label: 'nav_plans', icon: 'plans' }, { id: 'promos', label: 'nav_promos', icon: 'offers' },
    { id: 'invoices', label: 'nav_invoices', icon: 'contracts' }, { id: 'payments', label: 'nav_payments', icon: 'billing' },
    { id: 'settings', label: 'nav_settings', icon: 'settings' }, { id: 'audit', label: 'nav_audit', icon: 'audit' }
  ];

  function boot() {
    S.init().then(function () { return S.session(); }).then(function (s) {
      if (!s || s.role !== 'admin') return window.Auth.render({ role: 'admin', onDone: start });
      start(s);
    }).catch(function (e) { console.error(e); document.body.innerHTML = '<div class="auth-wrap"><div class="card auth center">' + esc(U.humanError(e)) + '</div></div>'; });
  }
  function start(s) { session = s; draw(); }
  function draw() {
    U.shell({ nav: NAV, sub: ar() ? 'لوحة الإدارة' : 'Admin panel', demo: S.mode === 'demo' });
    $('#who').textContent = session.email;
    $('#logout').onclick = function () { S.signOut().then(function () { location.hash = ''; location.reload(); }); };
    A.list('plans').then(function (p) { plans = p; route(); });
  }
  window.addEventListener('hashchange', function () { if (session) route(); });
  document.addEventListener('langchange', function () { if (session) draw(); });
  function route() {
    var id = (location.hash || '#overview').slice(1); if (!VIEWS[id]) id = 'overview';
    U.setActive(id, t(NAV.filter(function (n) { return n.id === id; })[0].label));
    var v = $('#view'); v.innerHTML = '<p class="muted">' + esc(t('loading')) + '</p>';
    var fresh = v.cloneNode(false); v.parentNode.replaceChild(fresh, v); // drop old listeners
    Promise.resolve(VIEWS[id](fresh)).catch(function (e) { console.error(e); fresh.innerHTML = '<div class="alert bad">' + esc(U.humanError(e)) + '</div>'; });
  }
  var reload = function () { A.list('plans').then(function (p) { plans = p; route(); }); };
  function head(title, btns) { return '<div class="section-head"><h2>' + esc(title) + '</h2><div class="row">' + (btns || '') + '</div></div>'; }
  function badge(s) { var m = { active: 'ok', paid: 'ok', trial: 'gold', suspended: 'bad', expired: 'bad', review: 'warn', pending: 'warn', issued: 'info', cancelled: '' }; return '<span class="badge ' + (m[s] || '') + '">' + esc(t(s)) + '</span>'; }
  function pName(id) { var p = plans.filter(function (x) { return x.id === id; })[0]; return p ? (ar() ? p.name : p.nameEn || p.name) : id; }
  function bind(v, h) { v.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (!b) return; var tr = b.closest('[data-id]'); h[b.dataset.act] && h[b.dataset.act](tr ? tr.dataset.id : null, b); }); }
  function btns(l) { return l.map(function (x) { return '<button class="btn ghost sm" data-act="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join(' '); }
  function kpi(v, l) { return '<div class="card kpi"><div class="v">' + v + '</div><div class="l">' + esc(l) + '</div></div>'; }
  function err(e) { U.toast(U.humanError(e), 'bad'); }

  var VIEWS = {};
  VIEWS.overview = function (v) {
    return Promise.all([A.list('tenants'), A.list('invoices'), A.list('payments')]).then(function (r) {
      var ten = r[0], inv = r[1], pay = r[2];
      var paying = ten.filter(function (x) { return x.status === 'active'; });
      var mrr = paying.reduce(function (s, x) { var p = plans.filter(function (y) { return y.id === x.plan; })[0]; if (!p) return s; return s + (x.cycle === 'yearly' ? p.priceYearly / 12 : p.priceMonthly); }, 0);
      var rev = inv.reduce(function (s, i) { return s + (i.type === 'credit' ? -i.net : i.net); }, 0);
      var vat = inv.reduce(function (s, i) { return s + (i.type === 'credit' ? -i.vat : i.vat); }, 0);
      var pend = pay.filter(function (p) { return p.status === 'pending'; });
      v.innerHTML = '<div class="kpis">' + kpi(U.money(mrr), t('mrr')) + kpi(U.money(rev), t('revenue') + ' (' + (ar() ? 'قبل الضريبة' : 'excl. VAT') + ')') + kpi('<span class="num">' + paying.length + ' / ' + ten.length + '</span>', t('paying') + ' / ' + t('tenants')) + kpi('<span class="num">' + pend.length + '</span>', t('pending_transfers')) + '</div>' +
        '<div class="two" style="margin-top:16px"><div class="card"><h3>' + esc(ar() ? 'ضريبة القيمة المضافة المحصلة' : 'Output VAT collected') + '</h3><div class="kpi" style="padding:0"><div class="v">' + U.money(vat) + '</div><div class="l">' + esc(ar() ? 'للإقرار الضريبي — راجع صفحة الفواتير' : 'For your VAT return — see Invoices') + '</div></div></div>' +
        '<div class="card"><h3>' + esc(t('pending_transfers')) + '</h3>' + (pend.length ? pend.map(function (p) { var tn = ten.filter(function (x) { return x.id === p.tenantId; })[0] || {}; return '<div class="row between small" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>' + esc(tn.name) + ' · <span class="num">' + esc(p.ref) + '</span></span>' + U.money(p.amount) + '</div>'; }).join('') + '<a class="btn sm" style="margin-top:10px" href="#payments">' + esc(t('nav_payments')) + '</a>' : '<p class="muted">' + esc(t('no_data')) + '</p>') + '</div></div>' +
        '<div class="card" style="margin-top:16px"><h3>' + esc(ar() ? 'توزيع الباقات' : 'Plan mix') + '</h3>' + plans.map(function (p) { var n = ten.filter(function (x) { return x.plan === p.id; }).length, pc = ten.length ? Math.round(n / ten.length * 100) : 0; return '<div style="margin:8px 0"><div class="row between small"><span>' + esc(pName(p.id)) + '</span><span class="num">' + n + '</span></div><div class="meter"><i style="width:' + pc + '%"></i></div></div>'; }).join('') + '</div>';
    });
  };

  VIEWS.tenants = function (v) {
    return A.list('tenants').then(function (list) {
      var q = '';
      v.innerHTML = head(t('nav_tenants') + ' (' + list.length + ')', '<button class="btn ghost sm" id="exp">' + esc(t('export_csv')) + '</button>') + '<div class="toolbar"><input class="input" type="search" id="q" placeholder="' + esc(t('search')) + '" aria-label="' + esc(t('search')) + '"></div><div id="tbl"></div>';
      function draw() {
        var rows = list.filter(function (x) { return !q || (x.name + ' ' + ((x.profile || {}).email || '') + ' ' + ((x.profile || {}).vatNumber || '')).toLowerCase().indexOf(q) !== -1; });
        $('#tbl', v).innerHTML = U.table({ rows: rows, cols: [
          { label: t('name'), render: function (r) { return '<strong>' + esc(r.name) + '</strong><div class="small muted">' + esc((r.profile || {}).email || '') + ' ' + esc(r.country || '') + '</div>'; } },
          { label: t('plan'), render: function (r) { return esc(pName(r.plan)) + ' · ' + esc(t(r.cycle || 'monthly')); } }, { label: t('status'), render: function (r) { return badge(r.status); } },
          { label: t('renews_on'), render: function (r) { return U.fmtDate(r.status === 'trial' ? r.trialEnds : r.paidUntil); } },
          { label: t('customers_count'), render: function (r) { return '<span class="num">' + (r.customersCount != null ? r.customersCount : '—') + '</span>'; } }
        ], actions: function (r) { return btns([['edit', t('edit')], r.status === 'suspended' ? ['act', t('activate')] : ['sus', t('suspend')]]); } });
      }
      draw();
      $('#q', v).addEventListener('input', function () { q = this.value.trim().toLowerCase(); draw(); });
      $('#exp', v).onclick = function () { U.download('dayem-tenants.csv', U.toCSV(list.map(function (x) { return Object.assign({}, x, { email: (x.profile || {}).email, vat: (x.profile || {}).vatNumber }); }), ['id', 'name', 'email', 'vat', 'country', 'plan', 'cycle', 'status', 'paidUntil', 'trialEnds', 'createdAt'])); };
      bind(v, {
        edit: function (id) {
          var x = list.filter(function (y) { return y.id === id; })[0];
          U.formModal({ title: x.name, value: x, fields: [{ k: 'plan', label: t('plan'), type: 'select', options: plans.map(function (p) { return [p.id, pName(p.id)]; }) }, { k: 'cycle', label: t('cycles'), type: 'select', options: [['monthly', t('monthly')], ['yearly', t('yearly')]] },
            { k: 'status', label: t('status'), type: 'select', options: [['active', t('active')], ['trial', t('trial')], ['suspended', t('suspended')]] }, { k: 'paidUntil', label: t('renews_on'), type: 'date' }, { k: 'trialEnds', label: t('trial_ends'), type: 'date' },
            { k: 'waPhoneNumberId', label: 'WhatsApp phone_number_id', ltr: true, hint: ar() ? 'يربط رقم واتساب المنشأة بعد التحقق منه — تتحكم به الإدارة فقط' : 'Links the verified WhatsApp number — admin only' },
            { k: 'smsSender', label: t('sms_sender') + ' ✓', ltr: true, max: 11, hint: ar() ? 'اسم المرسل المعتمد لدى المزود' : 'Approved sender at provider' }, { k: 'smsSenderPromo', label: t('sms_sender') + ' -AD ✓', ltr: true, max: 11 }],
            onOpen: function (form) { var ch = x.channels || {}; ['waPhoneNumberId', 'smsSender', 'smsSenderPromo'].forEach(function (k) { $('[name=' + k + ']', form).value = ch[k] || ''; }); },
            onSave: function (val) { var p = { plan: val.plan, cycle: val.cycle, status: val.status, paidUntil: val.paidUntil, trialEnds: val.trialEnds, channels: { waPhoneNumberId: val.waPhoneNumberId, smsSender: val.smsSender, smsSenderPromo: val.smsSenderPromo } }; return A.updateTenant(id, p).then(reload); } });
        },
        sus: function (id) { U.confirm(t('suspend') + '?', true).then(function (ok) { if (ok) A.updateTenant(id, { status: 'suspended' }).then(reload).catch(err); }); },
        act: function (id) { A.updateTenant(id, { status: 'active' }).then(reload).catch(err); }
      });
    });
  };

  VIEWS.plans = function (v) {
    var fields = function () { return [{ k: 'id', label: 'ID (slug)', required: true, ltr: true, validate: function (x) { return /^[a-z0-9-]{2,30}$/.test(x) ? '' : 'a-z 0-9 -'; } }, { k: 'order', label: ar() ? 'الترتيب' : 'Order', type: 'number', min: 0, step: 1 },
      { k: 'name', label: t('plan_name'), required: true }, { k: 'nameEn', label: t('plan_name_en'), required: true }, { k: 'priceMonthly', label: t('price_monthly'), type: 'number', min: 0, required: true }, { k: 'priceYearly', label: t('price_yearly'), type: 'number', min: 0, required: true },
      { k: 'customerLimit', label: t('customer_limit'), type: 'number', min: 1, step: 1, required: true }, { k: 'messageQuota', label: t('message_quota'), type: 'number', min: 0, step: 1, required: true },
      { k: 'features', label: t('features') + ' (AR)', type: 'textarea' }, { k: 'featuresEn', label: t('features') + ' (EN)', type: 'textarea' }, { k: 'popular', label: t('popular'), type: 'checkbox' }, { k: 'active', label: t('enabled'), type: 'checkbox' }]; };
    function toForm(p) { var o = Object.assign({}, p); o.features = String(p.features || '').split('|').join('\n'); o.featuresEn = String(p.featuresEn || '').split('|').join('\n'); return o; }
    function fromForm(o) { o.features = o.features.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).join('|'); o.featuresEn = o.featuresEn.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).join('|'); return o; }
    v.innerHTML = head(t('nav_plans'), '<button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') + '<div class="alert info" style="margin-bottom:14px">' + (ar() ? 'الأسعار قبل ضريبة القيمة المضافة. تغيير السعر يطبق على الاشتراكات الجديدة والتجديدات القادمة.' : 'Prices exclude VAT. Changes apply to new purchases and future renewals.') + '</div>' +
      U.table({ rows: plans.slice().sort(function (a, b) { return a.order - b.order; }), cols: [{ label: t('plan'), render: function (r) { return '<strong>' + esc(pName(r.id)) + '</strong>' + (r.popular ? ' <span class="badge gold">' + esc(t('popular')) + '</span>' : ''); } },
        { label: t('monthly'), render: function (r) { return U.money(r.priceMonthly); } }, { label: t('yearly'), render: function (r) { return U.money(r.priceYearly); } },
        { label: t('message_quota'), render: function (r) { return '<span class="num">' + r.messageQuota + '</span>'; } }, { label: t('status'), render: function (r) { return r.active ? badge('active') : '<span class="badge">' + esc(t('no')) + '</span>'; } }],
        actions: function () { return btns([['edit', t('edit')], ['del', t('del')]]); } });
    $('#addBtn', v).onclick = function () { U.formModal({ title: t('add'), fields: fields(), value: { active: true, order: plans.length + 1, features: '', featuresEn: '' }, onSave: function (val) { if (plans.some(function (p) { return p.id === val.id; })) return Promise.reject({ code: 'duplicate_code' }); return A.save('plans', fromForm(val)).then(reload); } }); };
    bind(v, {
      edit: function (id) { var p = plans.filter(function (x) { return x.id === id; })[0]; U.formModal({ title: t('edit'), fields: fields().map(function (f) { return f.k === 'id' ? Object.assign({}, f, { hint: ar() ? 'لا يمكن تغييره' : 'Cannot change' }) : f; }), value: toForm(p), onOpen: function (form) { $('[name=id]', form).readOnly = true; }, onSave: function (val) { val.id = id; return A.save('plans', fromForm(val)).then(reload); } }); },
      del: function (id) { U.confirm(ar() ? 'الأفضل تعطيل الباقة بدلاً من حذفها حتى لا تتأثر المنشآت المشتركة. حذف على أي حال؟' : 'Better to disable a plan so subscribed businesses are not affected. Delete anyway?', true).then(function (ok) { if (ok) A.remove('plans', id).then(reload).catch(err); }); }
    });
  };

  VIEWS.promos = function (v) {
    return A.list('promoCodes').then(function (list) {
      var fields = function (isNew) { return [{ k: 'code', label: t('code'), required: true, ltr: true, max: 30, validate: function (x) { return /^[A-Za-z0-9_-]{3,30}$/.test(x) ? '' : (ar() ? 'حروف إنجليزية وأرقام فقط' : 'Letters & digits only'); } },
        { k: 'type', label: t('promo_type'), type: 'select', options: [['percent', t('percent')], ['fixed', t('fixed')]] },
        { k: 'value', label: t('value'), type: 'number', min: 0, required: true, validate: function (x, root) { return $('[name=type]', root).value === 'percent' && x > 100 ? '≤ 100' : ''; } },
        { k: 'cycles', label: t('cycles'), type: 'select', options: [['any', t('any')], ['monthly', t('monthly')], ['yearly', t('yearly')]] },
        { k: 'plans', label: t('applies_plans'), type: 'tags', hint: plans.map(function (p) { return p.id; }).join(', '), validate: function (x) { var bad = x.filter(function (id) { return !plans.some(function (p) { return p.id === id; }); }); return bad.length ? bad.join(', ') + '?' : ''; } },
        { k: 'startsAt', label: t('starts'), type: 'date' }, { k: 'expiresAt', label: t('expires'), type: 'date', validate: function (x, root) { var s = $('[name=startsAt]', root).value; return x && s && x < s ? t('invalid_date') : ''; } },
        { k: 'maxRedemptions', label: t('max_uses') + ' (0 = ∞)', type: 'number', min: 0, step: 1 }, { k: 'perTenant', label: t('per_tenant') + ' (0 = ∞)', type: 'number', min: 0, step: 1 },
        { k: 'firstPaymentOnly', label: t('first_only'), type: 'checkbox' }, { k: 'active', label: t('enabled'), type: 'checkbox' }]; };
      v.innerHTML = head(t('nav_promos'), '<button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        U.table({ rows: list, cols: [{ label: t('code'), render: function (r) { return '<strong class="num">' + esc(r.code) + '</strong>'; } },
          { label: t('discount'), render: function (r) { return r.type === 'percent' ? '<span class="num">' + r.value + '%</span>' : U.money(r.value); } },
          { label: t('cycles'), render: function (r) { return esc(t(r.cycles || 'any')); } }, { label: t('expires'), render: function (r) { return U.fmtDate(r.expiresAt) + (r.expiresAt && r.expiresAt < E.todayISO() ? ' ' + '<span class="badge bad">' + esc(t('expired')) + '</span>' : ''); } },
          { label: t('uses'), render: function (r) { return '<span class="num">' + (r.redemptions || 0) + (r.maxRedemptions ? ' / ' + r.maxRedemptions : '') + '</span>'; } },
          { label: t('status'), render: function (r) { return r.active ? badge('active') : '<span class="badge">' + esc(t('no')) + '</span>'; } }],
          actions: function () { return btns([['edit', t('edit')], ['del', t('del')]]); } });
      $('#addBtn', v).onclick = function () { U.formModal({ title: t('add'), fields: fields(true), value: { type: 'percent', cycles: 'any', active: true, maxRedemptions: 0, perTenant: 1, redemptions: 0 }, onSave: function (val) { val.redemptions = 0; return A.save('promoCodes', val).then(reload); } }); };
      bind(v, {
        edit: function (id) { var p = list.filter(function (x) { return x.id === id; })[0]; U.formModal({ title: t('edit') + ' ' + p.code, fields: fields(false), value: p, onOpen: function (f) { $('[name=code]', f).readOnly = true; }, onSave: function (val) { val.id = id; val.code = p.code; return A.save('promoCodes', val).then(reload); } }); },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) A.remove('promoCodes', id).then(reload).catch(err); }); }
      });
    });
  };

  VIEWS.invoices = function (v) {
    return Promise.all([A.list('invoices'), A.list('tenants')]).then(function (r) {
      var list = r[0], tm = {}; r[1].forEach(function (x) { tm[x.id] = x; });
      var from = '', to = '';
      v.innerHTML = head(t('nav_invoices') + ' (' + list.length + ')', '<button class="btn ghost sm" id="exp">' + esc(t('export_csv')) + '</button>') +
        '<div class="toolbar"><label class="small">' + (ar() ? 'من' : 'From') + ' <input class="input" type="date" id="from" style="width:auto"></label><label class="small">' + (ar() ? 'إلى' : 'To') + ' <input class="input" type="date" id="to" style="width:auto"></label></div><div id="sum" class="small muted" style="margin-bottom:10px"></div><div id="tbl"></div>';
      function rows() { return list.filter(function (i) { var d = String(i.issuedAt).slice(0, 10); return (!from || d >= from) && (!to || d <= to); }); }
      function draw() {
        var rs = rows(), net = 0, vat = 0;
        rs.forEach(function (i) { var s = i.type === 'credit' ? -1 : 1; net += s * i.net; vat += s * i.vat; });
        $('#sum', v).innerHTML = (ar() ? 'الصافي: ' : 'Net: ') + U.money(net) + ' · ' + esc(t('vat')) + ': ' + U.money(vat);
        $('#tbl', v).innerHTML = U.table({ rows: rs, cols: [{ label: t('invoice_no'), render: function (x) { return '<strong class="num">' + esc(x.number) + '</strong>' + (x.type === 'credit' ? ' <span class="badge bad">' + esc(t('credit_note')) + '</span>' : '') + (x.creditedBy ? ' <span class="badge">→ ' + esc(x.creditedBy) + '</span>' : ''); } },
          { label: t('customer'), render: function (x) { return esc((tm[x.tenantId] || {}).name || x.buyer.name); } }, { label: t('type'), render: function (x) { return esc(x.kind === 'standard' ? t('tax_invoice') : t('simplified_invoice')); } },
          { label: t('date'), render: function (x) { return U.fmtDate(x.issuedAt); } }, { label: t('total'), render: function (x) { return U.money(x.total); } }],
          actions: function (x) { return '<a class="btn ghost sm" href="invoice.html?id=' + encodeURIComponent(x.id) + '" target="_blank" rel="noopener">' + esc(t('view')) + '</a>' + (x.type === 'invoice' && !x.creditedBy ? ' ' + btns([['cn', t('issue_credit')]]) : ''); } });
      }
      draw();
      $('#from', v).onchange = function () { from = this.value; draw(); }; $('#to', v).onchange = function () { to = this.value; draw(); };
      $('#exp', v).onclick = function () { U.download('dayem-invoices.csv', U.toCSV(rows().map(function (i) { return { number: i.number, type: i.type, kind: i.kind, date: i.issuedAt, buyer: i.buyer.name, buyerVat: i.buyer.vatNumber, net: i.type === 'credit' ? -i.net : i.net, vat: i.type === 'credit' ? -i.vat : i.vat, total: i.type === 'credit' ? -i.total : i.total, ref: i.refInvoice || '' }; }), ['number', 'type', 'kind', 'date', 'buyer', 'buyerVat', 'net', 'vat', 'total', 'ref'])); };
      bind(v, { cn: function (id) {
        U.formModal({ title: t('issue_credit'), fields: [{ k: 'reason', label: t('reason'), required: true, full: true }], saveLabel: t('issue_credit'),
          extra: '<div class="alert warn full small">' + (ar() ? 'حسب أنظمة هيئة الزكاة والضريبة والجمارك لا تُحذف الفواتير، بل يصدر إشعار دائن مرتبط بالفاتورة الأصلية. لا يتم استرداد المبلغ تلقائياً.' : 'Under ZATCA rules invoices are never deleted — a credit note referencing the original is issued. Refund the money separately.') + '</div>',
          onSave: function (val) { return A.creditNote(id, val.reason).then(reload); } });
      } });
    });
  };

  VIEWS.payments = function (v) {
    return Promise.all([A.list('payments'), A.list('tenants')]).then(function (r) {
      var list = r[0].sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }), tm = {}; r[1].forEach(function (x) { tm[x.id] = x; });
      v.innerHTML = head(t('nav_payments') + ' (' + list.length + ')') + U.table({ rows: list, cols: [{ label: t('date'), render: function (x) { return U.fmtDate(x.createdAt, true); } },
        { label: t('customer'), render: function (x) { return esc((tm[x.tenantId] || {}).name || x.tenantId); } }, { label: t('pay_method'), render: function (x) { return esc(t(x.method === 'bank' ? 'bank_transfer' : x.method)) + '<div class="small muted num">' + esc(x.ref || '') + '</div>'; } },
        { label: t('amount'), render: function (x) { return U.money(x.amount); } }, { label: t('status'), render: function (x) { return badge(x.status) + (x.promoCode ? ' <span class="badge info num">' + esc(x.promoCode) + '</span>' : ''); } }],
        actions: function (x) { return x.status === 'pending' ? btns([['paid', t('mark_paid')]]) : ''; } });
      bind(v, { paid: function (id, b) { U.confirm(ar() ? 'تأكيد استلام التحويل في الحساب البنكي؟ سيتم تفعيل الباقة وإصدار الفاتورة الضريبية.' : 'Confirm the transfer arrived? This activates the plan and issues the tax invoice.').then(function (ok) { if (!ok) return; U.busy(b, true); A.markPaid(id).then(function () { U.toast(t('payment_ok'), 'ok'); reload(); }).catch(function (e) { U.busy(b, false); err(e); }); }); } });
    });
  };

  VIEWS.settings = function (v) {
    return A.settings().then(function (s) {
      var f = [{ k: 'sellerName', label: t('legal_name'), required: true }, { k: 'sellerNameEn', label: t('legal_name_en'), required: true },
        { k: 'sellerVat', label: t('vat_number'), required: true, ltr: true, validate: function (x) { return E.isValidSaudiVAT(x) ? '' : t('invalid_vat'); } }, { k: 'sellerCr', label: t('cr_number'), required: true, ltr: true },
        { k: 'sellerAddress', label: t('address') + ' (AR)', required: true }, { k: 'sellerAddressEn', label: t('address') + ' (EN)' },
        { k: 'invoicePrefix', label: t('invoice_prefix'), ltr: true, required: true, validate: function (x) { return /^[A-Z0-9]{2,8}$/.test(x) ? '' : 'A-Z 0-9'; } },
        { k: 'vatSA', label: t('vat_rates') + ' — SA %', type: 'number', min: 0 }, { k: 'vatDefault', label: t('vat_rates') + ' — ' + (ar() ? 'باقي الدول' : 'other countries') + ' %', type: 'number', min: 0, hint: ar() ? 'استشر محاسبك بخصوص تصدير الخدمات خارج المملكة' : 'Ask your accountant about exported services' },
        { k: 'bankName', label: ar() ? 'اسم البنك' : 'Bank name' }, { k: 'iban', label: t('bank_details'), ltr: true, validate: function (x) { return x && !/^SA\d{22}$/.test(x.replace(/\s/g, '')) ? (ar() ? 'الآيبان السعودي يبدأ بـ SA ويتكون من 24 خانة' : 'Saudi IBAN: SA + 22 digits') : ''; } },
        { k: 'm_card', label: t('card'), type: 'checkbox' }, { k: 'm_applepay', label: t('applepay'), type: 'checkbox' }, { k: 'm_stcpay', label: t('stcpay'), type: 'checkbox' }, { k: 'm_bank', label: t('bank_transfer'), type: 'checkbox' }];
      var m = s.methods || {}, vr = s.vatRates || {};
      var val = Object.assign({}, s, { vatSA: vr.SA != null ? vr.SA : 15, vatDefault: vr['default'] != null ? vr['default'] : 15, m_card: m.card !== false, m_applepay: m.applepay !== false, m_stcpay: m.stcpay !== false, m_bank: m.bank !== false });
      v.innerHTML = '<form class="card" id="sf" novalidate><h3>' + esc(t('seller_info')) + '</h3><div class="alert info small" style="margin-bottom:14px">' + (ar() ? 'هذه البيانات تظهر في كل فاتورة ضريبية ورمز QR. تأكد أنها مطابقة لشهادة التسجيل في ضريبة القيمة المضافة.' : 'Printed on every tax invoice and its QR. Must match your VAT registration certificate.') + '</div><div class="grid-form">' + f.map(function (x) { return U.fieldHTML(x, val[x.k]); }).join('') + '</div><div class="row" style="margin-top:16px"><button class="btn">' + esc(t('save')) + '</button></div></form>';
      $('#sf', v).addEventListener('submit', function (e) {
        e.preventDefault(); var o = U.readForm(this, f); if (!o) return;
        var out = { sellerName: o.sellerName, sellerNameEn: o.sellerNameEn, sellerVat: o.sellerVat, sellerCr: o.sellerCr, sellerAddress: o.sellerAddress, sellerAddressEn: o.sellerAddressEn, invoicePrefix: o.invoicePrefix, bankName: o.bankName, iban: o.iban.replace(/\s/g, ''),
          vatRates: { SA: Number(o.vatSA === '' ? 15 : o.vatSA), 'default': Number(o.vatDefault === '' ? 15 : o.vatDefault) }, methods: { card: o.m_card, applepay: o.m_applepay, stcpay: o.m_stcpay, bank: o.m_bank } };
        var b = $('button', this); U.busy(b, true); A.saveSettings(out).then(function () { U.busy(b, false); U.toast(t('saved'), 'ok'); }).catch(function (er) { U.busy(b, false); err(er); });
      });
    });
  };

  VIEWS.audit = function (v) {
    return A.list('audit').then(function (list) {
      list.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      v.innerHTML = head(t('nav_audit')) + U.table({ rows: list.slice(0, 300), cols: [{ label: t('date'), render: function (x) { return U.fmtDate(x.at, true); } }, { label: t('actor'), k: 'actor' }, { label: t('action'), render: function (x) { return '<code>' + esc(x.action) + '</code>'; } }, { label: t('details'), k: 'details' }] });
    });
  };

  boot();
})();
