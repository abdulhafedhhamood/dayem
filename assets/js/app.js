/* Dayem — business (tenant) app */
(function () {
  'use strict';
  var S = window.Store, E = window.DayemEngine, U = window.UI, esc = U.esc, $ = U.$, $$ = U.$$;
  var t = function (k, v) { return window.I18N.t(k, v); };
  var ar = function () { return window.I18N.lang === 'ar'; };
  var state = { session: null, tenant: null, plans: [] };
  var NAV = [
    { id: 'dashboard', label: 'nav_dashboard', icon: 'dashboard' }, { id: 'customers', label: 'nav_customers', icon: 'customers' },
    { id: 'contracts', label: 'nav_contracts', icon: 'contracts' }, { id: 'rules', label: 'nav_rules', icon: 'rules' },
    { id: 'templates', label: 'nav_templates', icon: 'templates' }, { id: 'offers', label: 'nav_offers', icon: 'offers' },
    { id: 'campaigns', label: 'nav_campaigns', icon: 'campaigns' }, { id: 'messages', label: 'nav_messages', icon: 'messages' },
    { id: 'billing', label: 'nav_billing', icon: 'billing' }, { id: 'settings', label: 'nav_settings', icon: 'settings' }
  ];
  var CATS = ['insurance', 'vehicle', 'health', 'fitness', 'education', 'realestate', 'software', 'maintenance', 'other'];
  function catOpts(withAll) { return (withAll ? [['all', t('all')]] : []).concat(CATS.map(function (c) { return [c, t('cat_' + c)]; })); }
  function chOpts(both) { return [['whatsapp', t('whatsapp')], ['sms', t('sms')]].concat(both ? [['both', t('both')]] : []); }

  /* ---------- boot ---------- */
  function boot() {
    S.init().then(function () { return S.session(); }).then(function (s) {
      if (!s) return window.Auth.render({ role: 'owner', onDone: start });
      start(s);
    }).catch(fatal);
  }
  function fatal(e) { console.error(e); document.body.innerHTML = '<div class="auth-wrap"><div class="card auth center"><h2>' + esc(t('error_generic')) + '</h2><p class="muted small">' + esc(U.humanError(e)) + '</p><button class="btn" onclick="location.reload()">↻</button></div></div>'; }
  function start(s) {
    if (s.role === 'admin' && !s.tenantId) { location.href = 'admin.html'; return; }
    if (!s.tenantId) return window.Auth.onboard(s, start); // first Google/Apple sign-in
    state.session = s;
    Promise.all([S.getTenant(), S.plans()]).then(function (r) {
      state.tenant = r[0]; state.plans = r[1];
      U.shell({ nav: NAV, sub: state.tenant.name, demo: S.mode === 'demo' });
      $('#who').textContent = s.email;
      $('#logout').onclick = function () { S.signOut().then(function () { location.hash = ''; location.reload(); }); };
      handleReturnFromPayment().then(route);
    }).catch(fatal);
  }
  window.addEventListener('hashchange', function () { if (state.tenant) route(); });
  document.addEventListener('langchange', function () { if (state.tenant) { U.shell({ nav: NAV, sub: state.tenant.name, demo: S.mode === 'demo' }); $('#who').textContent = state.session.email; $('#logout').onclick = function () { S.signOut().then(function () { location.reload(); }); }; route(); } });

  function route() {
    var id = (location.hash || '#dashboard').slice(1).split('?')[0];
    if (!VIEWS[id]) id = 'dashboard';
    var nav = NAV.filter(function (n) { return n.id === id; })[0];
    U.setActive(id, t(nav.label));
    var old = $('#view'), v = old.cloneNode(false); old.parentNode.replaceChild(v, old); // drop old listeners
    v.innerHTML = '<p class="muted">' + esc(t('loading')) + '</p>';
    Promise.resolve(VIEWS[id](v)).catch(function (e) { console.error(e); v.innerHTML = '<div class="alert bad">' + esc(U.humanError(e)) + '</div>'; });
    window.scrollTo(0, 0);
  }
  function reload() { route(); }
  function head(title, btns) { return '<div class="section-head"><h2>' + esc(title) + '</h2><div class="row">' + (btns || '') + '</div></div>'; }
  function statusBadge(s) {
    var m = { active: 'ok', sent: 'ok', delivered: 'ok', paid: 'ok', renewed: 'info', trial: 'gold', draft: '', scheduled: 'info', queued: 'info', pending: 'warn', failed: 'bad', expired: 'bad', cancelled: '', suspended: 'bad', skipped: 'warn', issued: 'info' };
    return '<span class="badge ' + (m[s] || '') + '">' + esc(t(s)) + '</span>';
  }
  function custMap(list) { var o = {}; list.forEach(function (c) { o[c.id] = c; }); return o; }
  function plan() { return state.plans.filter(function (p) { return p.id === state.tenant.plan; })[0] || {}; }
  function pName(p) { return ar() ? p.name : p.nameEn || p.name; }
  function bindActions(v, handlers) {
    v.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b || !v.contains(b)) return;
      var tr = b.closest('[data-id]'); var h = handlers[b.dataset.act]; if (h) h(tr ? tr.dataset.id : null, b);
    });
  }
  function rowBtns(list) { return list.map(function (x) { return '<button class="btn ghost sm" data-act="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join(' '); }

  /* ---------- views ---------- */
  var VIEWS = {};

  VIEWS.dashboard = function (v) {
    return Promise.all([S.list('customers'), S.list('contracts'), S.list('messages')]).then(function (r) {
      var cus = r[0], con = r[1], msgs = r[2], today = E.todayISO(), cm = custMap(cus), p = plan();
      var active = con.filter(function (c) { return c.status !== 'cancelled' && c.endDate >= today; });
      var soon = active.filter(function (c) { return E.daysBetween(today, c.endDate) <= 30 && c.status !== 'renewed'; }).sort(function (a, b) { return a.endDate.localeCompare(b.endDate); });
      var mk = E.monthKey(today), used = Number((state.tenant.usage || {})[mk] || 0), quota = Number(p.messageQuota || 0);
      var renewed = con.filter(function (c) { return c.status === 'renewed'; }).length, closed = renewed + con.filter(function (c) { return c.endDate < today && c.status !== 'renewed'; }).length;
      var rate = closed ? Math.round(renewed / closed * 100) : 0;
      var tn = state.tenant, banner = '';
      if (tn.status === 'trial') banner = '<div class="alert info" style="margin-bottom:14px">' + esc(t('trial')) + ' — ' + esc(t('trial_ends')) + ': ' + U.fmtDate(tn.trialEnds) + ' · <a href="#billing">' + esc(t('change_plan')) + '</a></div>';
      if (tn.status === 'suspended') banner = '<div class="alert bad" style="margin-bottom:14px">' + esc(t('suspended')) + ' — <a href="#billing">' + esc(t('change_plan')) + '</a></div>';
      v.innerHTML = banner + '<div class="kpis">' +
        kpi(cus.length, t('k_customers')) + kpi(active.length, t('k_active')) + kpi(soon.length, t('k_expiring')) + kpi(used + ' / ' + quota, t('k_messages'), quota ? used / quota : 0) +
        '</div><div class="two" style="margin-top:16px"><div class="card"><div class="section-head"><h3 style="margin:0">' + esc(t('upcoming')) + '</h3><button class="btn sm" id="runBtn">' + esc(t('run_reminders')) + '</button></div>' +
        (soon.length ? '<div class="stack">' + soon.slice(0, 8).map(function (c) {
          var d = E.daysBetween(today, c.endDate), cu = cm[c.customerId] || {};
          return '<div class="row between" style="border-bottom:1px solid var(--line);padding-bottom:8px"><div><strong>' + esc(cu.name || '—') + '</strong><div class="small muted">' + esc(c.item) + ' · <span class="num">' + esc(c.number || '') + '</span></div></div><span class="badge ' + (d <= 3 ? 'bad' : d <= 14 ? 'warn' : 'info') + '"><span class="num">' + d + '</span> ' + esc(t('days')) + '</span></div>';
        }).join('') + '</div>' : '<p class="muted">' + esc(t('no_data')) + '</p>') +
        '</div><div class="card"><h3>' + esc(t('k_renewal')) + '</h3><div class="kpi" style="padding:0"><div class="v num">' + rate + '%</div></div><div class="meter" style="margin:10px 0 18px"><i style="width:' + rate + '%"></i></div>' +
        '<h3>' + esc(t('nav_messages')) + '</h3>' + (msgs.length ? msgs.slice(0, 5).map(function (m) { return '<div class="row between small" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>' + esc(m.customerName) + ' · ' + esc(t(m.channel)) + '</span>' + statusBadge(m.status) + '</div>'; }).join('') : '<p class="muted">' + esc(t('no_data')) + '</p>') +
        '</div></div>';
      $('#runBtn').onclick = function () { runReminders(this); };
    });
  };
  function kpi(val, label, ratio) { return '<div class="card kpi"><div class="v num">' + esc(val) + '</div><div class="l">' + esc(label) + '</div>' + (ratio != null ? '<div class="meter" style="margin-top:8px"><i style="width:' + Math.min(100, Math.round(ratio * 100)) + '%;' + (ratio > .9 ? 'background:var(--bad)' : '') + '"></i></div>' : '') + '</div>'; }
  function runReminders(btn) {
    U.busy(btn, true);
    S.runReminders().then(function (r) {
      U.busy(btn, false);
      var reasons = {}; (r.skipped || []).forEach(function (s) { reasons[s.reason] = (reasons[s.reason] || 0) + 1; });
      var body = '<p>' + esc(t('run_result', { n: r.created, s: (r.skipped || []).length })) + '</p>' + (Object.keys(reasons).length ? '<ul>' + Object.keys(reasons).map(function (k) { return '<li>' + esc(t('r_' + k)) + ': <span class="num">' + reasons[k] + '</span></li>'; }).join('') + '</ul>' : '') + (S.mode === 'demo' ? '<p class="small muted">' + esc(t('demo_mode')) + '</p>' : '');
      U.modal({ title: t('run_reminders'), body: body, actions: [{ label: t('nav_messages'), onClick: function (b, c) { c(); location.hash = 'messages'; } }] });
      refreshTenant().then(reload);
    }).catch(function (e) { U.busy(btn, false); U.toast(U.humanError(e), 'bad'); });
  }
  function refreshTenant() { return S.getTenant().then(function (x) { state.tenant = x; }); }

  /* customers */
  function customerFields() {
    return [{ k: 'name', label: t('name'), required: true }, { k: 'phone', label: t('phone'), type: 'tel', required: true, hint: '05xxxxxxxx / +9665xxxxxxxx' },
      { k: 'email', label: t('email'), type: 'email' }, { k: 'lang', label: t('language'), type: 'select', options: [['ar', t('arabic')], ['en', t('english')]] },
      { k: 'tags', label: t('tags'), type: 'tags', hint: t('tags_hint') }, { k: 'consentSource', label: t('consent_source'), hint: ar() ? 'مثال: نموذج ورقي، الموقع، واتساب' : 'e.g. paper form, website, WhatsApp' },
      { k: 'marketingConsent', label: t('consent_label'), type: 'checkbox' }, { k: 'optedOut', label: t('opted_out'), type: 'checkbox' },
      { k: 'notes', label: t('notes'), type: 'textarea' }];
  }
  function saveCustomer(existing) {
    return function (val) {
      if (val.marketingConsent && (!existing || !existing.marketingConsent)) val.consentDate = E.todayISO();
      if (!val.marketingConsent) val.consentDate = existing && existing.marketingConsent ? '' : (existing && existing.consentDate) || '';
      if (val.optedOut && (!existing || !existing.optedOut)) { val.optedOutAt = new Date().toISOString(); val.marketingConsent = false; }
      return existing ? S.update('customers', existing.id, val) : S.add('customers', val);
    };
  }
  VIEWS.customers = function (v) {
    return S.list('customers').then(function (list) {
      var q = '';
      v.innerHTML = head(t('nav_customers') + ' (' + list.length + ')', '<button class="btn ghost sm" id="imp">' + esc(t('import_csv')) + '</button><button class="btn ghost sm" id="exp">' + esc(t('export_csv')) + '</button><button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        '<div class="toolbar"><input class="input" type="search" id="q" placeholder="' + esc(t('search')) + '" aria-label="' + esc(t('search')) + '"></div><div id="tbl"></div><input type="file" id="file" accept=".csv,text/csv" hidden>';
      function draw() {
        var rows = list.filter(function (c) { return !q || (c.name + ' ' + c.phone + ' ' + (c.email || '') + ' ' + (c.tags || []).join(' ')).toLowerCase().indexOf(q) !== -1; });
        $('#tbl').innerHTML = U.table({ rows: rows.slice(0, 500), cols: [
          { label: t('name'), render: function (r) { return '<strong>' + esc(r.name) + '</strong>'; } },
          { label: t('phone'), render: function (r) { return '<span class="num">+' + esc(r.phone) + '</span>'; } },
          { label: t('tags'), render: function (r) { return (r.tags || []).map(function (x) { return '<span class="badge">' + esc(x) + '</span>'; }).join(' '); } },
          { label: t('consent'), render: function (r) { return r.optedOut ? '<span class="badge bad">' + esc(t('opted_out')) + '</span>' : r.marketingConsent ? '<span class="badge ok">' + esc(t('opted_in')) + '</span>' : '<span class="badge">' + esc(t('no_consent')) + '</span>'; } }
        ], actions: function () { return rowBtns([['edit', t('edit')], ['del', t('del')]]); } });
      }
      draw();
      $('#q').addEventListener('input', function () { q = this.value.trim().toLowerCase(); draw(); });
      $('#addBtn').onclick = function () { U.formModal({ title: t('add') + ' — ' + t('customer'), fields: customerFields(), value: { lang: 'ar' }, onSave: function (val) { return saveCustomer(null)(val).then(reload); } }); };
      $('#exp').onclick = function () { U.download('dayem-customers-' + E.todayISO() + '.csv', U.toCSV(list, ['name', 'phone', 'email', 'lang', 'tags', 'marketingConsent', 'consentSource', 'consentDate', 'optedOut', 'notes'])); };
      $('#imp').onclick = function () {
        U.modal({ title: t('import_csv'), body: '<p class="small">' + (ar() ? 'الأعمدة المطلوبة في أول سطر: name, phone — واختيارياً: email, lang, tags, consent (yes/no), item, number, category, end_date (YYYY-MM-DD), amount. إذا وُجد end_date يتم إنشاء اشتراك تلقائياً.' : 'First row headers: name, phone — optional: email, lang, tags, consent (yes/no), item, number, category, end_date (YYYY-MM-DD), amount. Rows with end_date also create a subscription.') + '</p>',
          actions: [{ label: t('cancel'), cls: 'ghost', onClick: function (b, c) { c(); } }, { label: ar() ? 'اختر ملف CSV' : 'Choose CSV file', onClick: function (b, c) { c(); $('#file').click(); } }] });
      };
      $('#file').onchange = function () {
        var f = this.files[0]; if (!f) return; var rd = new FileReader();
        rd.onload = function () { importCSV(String(rd.result), list).then(function (n) { U.toast(t('imported') + ': ' + n, 'ok'); reload(); }).catch(function (e) { U.toast(U.humanError(e), 'bad'); }); };
        rd.readAsText(f, 'utf-8'); this.value = '';
      };
      bindActions(v, {
        edit: function (id) { var c = list.filter(function (x) { return x.id === id; })[0]; U.formModal({ title: t('edit') + ' — ' + c.name, fields: customerFields(), value: c, onSave: function (val) { return saveCustomer(c)(val).then(reload); } }); },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) S.remove('customers', id).then(function () { U.toast(t('deleted'), 'ok'); reload(); }).catch(function (e) { U.toast(U.humanError(e), 'bad'); }); }); }
      });
    });
  };
  function importCSV(text, existing) {
    var rows = U.parseCSV(text), have = {}, bad = 0; existing.forEach(function (c) { have[c.phone] = c; });
    var customers = [], contracts = [];
    rows.forEach(function (r) {
      var phone = E.normalizePhone(r.phone || r.mobile || r['الجوال'] || ''), name = r.name || r['الاسم'] || '';
      if (!phone || !name) { bad++; return; }
      var yes = /^(yes|y|1|true|نعم)$/i.test(r.consent || '');
      if (!have[phone]) { var c = { name: name, phone: phone, email: E.isValidEmail(r.email) ? r.email : '', lang: r.lang === 'en' ? 'en' : 'ar', tags: (r.tags || '').split(/[;|،]/).map(function (s) { return s.trim(); }).filter(Boolean), marketingConsent: yes, consentSource: yes ? 'CSV import' : '', consentDate: yes ? E.todayISO() : '', optedOut: false }; customers.push(c); have[phone] = c; }
      if (r.end_date && E.isValidISODate(r.end_date)) contracts.push({ phone: phone, item: r.item || '', number: r.number || '', category: CATS.indexOf(r.category) !== -1 ? r.category : 'other', endDate: r.end_date, startDate: E.isValidISODate(r.start_date) ? r.start_date : '', amount: Number(r.amount) || '', status: 'active' });
    });
    return S.addMany('customers', customers).then(function (n) {
      if (!contracts.length) return n;
      return S.list('customers').then(function (all) {
        var byPhone = {}; all.forEach(function (c) { byPhone[c.phone] = c.id; });
        return S.addMany('contracts', contracts.filter(function (k) { return byPhone[k.phone]; }).map(function (k) { var o = Object.assign({}, k, { customerId: byPhone[k.phone] }); delete o.phone; return o; })).then(function () { return n; });
      });
    }).then(function (n) { if (bad) U.toast((ar() ? 'صفوف غير صالحة: ' : 'Invalid rows: ') + bad, 'bad'); return n; });
  }

  /* contracts */
  VIEWS.contracts = function (v) {
    return Promise.all([S.list('contracts'), S.list('customers')]).then(function (r) {
      var list = r[0], cus = r[1], cm = custMap(cus), today = E.todayISO(), q = '', filt = 'all';
      var fields = function () { return [
        { k: 'customerId', label: t('customer'), type: 'select', required: true, options: [['', '—']].concat(cus.map(function (c) { return [c.id, c.name + ' (+' + c.phone + ')']; })) },
        { k: 'item', label: t('item'), required: true }, { k: 'number', label: t('number'), ltr: true }, { k: 'category', label: t('category'), type: 'select', options: catOpts() },
        { k: 'startDate', label: t('start_date'), type: 'date' }, { k: 'endDate', label: t('end_date'), type: 'date', required: true, validate: function (val, root) { var s = $('[name=startDate]', root).value; return s && val && val < s ? t('invalid_date') : ''; } },
        { k: 'amount', label: t('amount'), type: 'number', min: 0 }, { k: 'status', label: t('status'), type: 'select', options: [['active', t('active')], ['renewed', t('renewed')], ['cancelled', t('cancelled')]] }, { k: 'notes', label: t('notes'), type: 'textarea' }]; };
      v.innerHTML = head(t('nav_contracts') + ' (' + list.length + ')', '<button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        (cus.length ? '' : '<div class="alert info" style="margin-bottom:12px">' + (ar() ? 'أضف عملاء أولاً من صفحة العملاء.' : 'Add customers first.') + '</div>') +
        '<div class="toolbar"><input class="input" type="search" id="q" placeholder="' + esc(t('search')) + '" aria-label="' + esc(t('search')) + '"><div class="seg" role="group">' +
        [['all', t('all')], ['30', t('k_expiring')], ['expired', t('expired')]].map(function (x) { return '<button type="button" data-f="' + x[0] + '" class="' + (x[0] === 'all' ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div><div id="tbl"></div>';
      function draw() {
        var rows = list.filter(function (c) {
          var cu = cm[c.customerId] || {}, d = E.daysBetween(today, c.endDate);
          if (filt === '30' && !(d >= 0 && d <= 30 && c.status === 'active')) return false;
          if (filt === 'expired' && !(d < 0 && c.status === 'active')) return false;
          return !q || ((cu.name || '') + ' ' + c.item + ' ' + (c.number || '')).toLowerCase().indexOf(q) !== -1;
        }).sort(function (a, b) { return a.endDate.localeCompare(b.endDate); });
        $('#tbl').innerHTML = U.table({ rows: rows, cols: [
          { label: t('customer'), render: function (r) { return '<strong>' + esc((cm[r.customerId] || {}).name || '—') + '</strong>'; } },
          { label: t('item'), render: function (r) { return esc(r.item) + '<div class="small muted num">' + esc(r.number || '') + '</div>'; } },
          { label: t('end_date'), render: function (r) { return U.fmtDate(r.endDate); } },
          { label: t('days_left'), render: function (r) { var d = E.daysBetween(today, r.endDate); if (r.status !== 'active') return statusBadge(r.status); return d < 0 ? '<span class="badge bad">' + esc(t('expired')) + '</span>' : '<span class="badge ' + (d <= 3 ? 'bad' : d <= 14 ? 'warn' : 'ok') + '"><span class="num">' + d + '</span> ' + esc(t('days')) + '</span>'; } },
          { label: t('amount'), render: function (r) { return r.amount !== '' && r.amount != null ? U.money(r.amount) : ''; } }
        ], actions: function (r) { return rowBtns((r.status === 'active' ? [['renew', t('mark_renewed')]] : []).concat([['edit', t('edit')], ['del', t('del')]])); } });
      }
      draw();
      $('#q').addEventListener('input', function () { q = this.value.trim().toLowerCase(); draw(); });
      $$('.seg button', v).forEach(function (b) { b.onclick = function () { filt = b.dataset.f; $$('.seg button', v).forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); }; });
      $('#addBtn').onclick = function () { if (!cus.length) { location.hash = 'customers'; return; } U.formModal({ title: t('add') + ' — ' + t('nav_contracts'), fields: fields(), value: { status: 'active', category: 'insurance', startDate: today }, onSave: function (val) { return S.add('contracts', val).then(reload); } }); };
      bindActions(v, {
        edit: function (id) { var c = list.filter(function (x) { return x.id === id; })[0]; U.formModal({ title: t('edit'), fields: fields(), value: c, onSave: function (val) { return S.update('contracts', id, val).then(reload); } }); },
        renew: function (id) {
          var c = list.filter(function (x) { return x.id === id; })[0], len = c.startDate ? E.daysBetween(c.startDate, c.endDate) : 365;
          var nf = [{ k: 'endDate', label: (ar() ? 'تاريخ الانتهاء الجديد' : 'New expiry date'), type: 'date', required: true }, { k: 'amount', label: t('amount'), type: 'number', min: 0 }];
          U.formModal({ title: t('mark_renewed'), fields: nf, value: { endDate: E.addDaysISO(c.endDate, Math.max(28, len)), amount: c.amount }, onSave: function (val) {
            // keep history: close old record, create the renewed period
            return S.update('contracts', id, { status: 'renewed' }).then(function () { return S.add('contracts', { customerId: c.customerId, item: c.item, number: c.number, category: c.category, startDate: c.endDate, endDate: val.endDate, amount: val.amount, status: 'active', renewedFrom: id }); }).then(reload);
          } });
        },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) S.remove('contracts', id).then(function () { U.toast(t('deleted'), 'ok'); reload(); }); }); }
      });
    });
  };

  /* rules */
  VIEWS.rules = function (v) {
    return Promise.all([S.list('rules'), S.list('templates'), S.list('offers')]).then(function (r) {
      var list = r[0], tpls = r[1], offs = r[2], tm = custMap(tpls);
      var fields = function () { return [{ k: 'name', label: t('rule_name'), required: true }, { k: 'category', label: t('category'), type: 'select', options: catOpts(true) },
        { k: 'daysBefore', label: t('days_before'), type: 'number', min: 0, step: 1, required: true }, { k: 'channel', label: t('channel'), type: 'select', options: chOpts(true) },
        { k: 'templateId', label: t('template'), type: 'select', required: true, options: [['', '—']].concat(tpls.map(function (x) { return [x.id, x.name]; })) },
        { k: 'offerId', label: t('offer'), type: 'select', options: [['', t('none')]].concat(offs.map(function (x) { return [x.id, x.code + ' — ' + x.title]; })) },
        { k: 'active', label: t('enabled'), type: 'checkbox' }]; };
      v.innerHTML = head(t('nav_rules'), '<button class="btn ghost sm" id="runBtn">' + esc(t('run_reminders')) + '</button><button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        '<div class="alert info" style="margin-bottom:14px">' + (ar() ? 'يعمل النظام تلقائياً كل يوم الساعة 10 صباحاً بتوقيت الرياض، ويرسل التذكير مرة واحدة فقط لكل اشتراك وقاعدة. الرسائل التسويقية تُرسل فقط لمن لديه موافقة، ولا تُرسل في أوقات المنع.' : 'Runs automatically every day at 10:00 Riyadh time, sending each reminder once per subscription and rule. Marketing messages go only to customers with consent and never during quiet hours.') + '</div>' +
        U.table({ rows: list.sort(function (a, b) { return b.daysBefore - a.daysBefore; }), cols: [
          { label: t('rule_name'), render: function (r) { return '<strong>' + esc(r.name) + '</strong>'; } }, { label: t('days_before'), render: function (r) { return '<span class="num">' + esc(r.daysBefore) + '</span>'; } },
          { label: t('channel'), render: function (r) { return esc(t(r.channel)); } }, { label: t('template'), render: function (r) { var x = tm[r.templateId]; return x ? esc(x.name) + (x.kind === 'promo' ? ' <span class="badge gold">' + esc(t('kind_promo')) + '</span>' : '') : '<span class="badge bad">' + esc(t('r_no_template')) + '</span>'; } },
          { label: t('status'), render: function (r) { return r.active !== false ? '<span class="badge ok">' + esc(t('enabled')) + '</span>' : '<span class="badge">' + esc(t('no')) + '</span>'; } }
        ], actions: function () { return rowBtns([['edit', t('edit')], ['del', t('del')]]); } });
      $('#runBtn').onclick = function () { runReminders(this); };
      $('#addBtn').onclick = function () { U.formModal({ title: t('add'), fields: fields(), value: { daysBefore: 14, channel: 'whatsapp', category: 'all', active: true }, onSave: function (val) { return S.add('rules', val).then(reload); } }); };
      bindActions(v, {
        edit: function (id) { var x = list.filter(function (y) { return y.id === id; })[0]; U.formModal({ title: t('edit'), fields: fields(), value: x, onSave: function (val) { return S.update('rules', id, val).then(reload); } }); },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) S.remove('rules', id).then(reload); }); }
      });
    });
  };

  /* templates */
  VIEWS.templates = function (v) {
    return S.list('templates').then(function (list) {
      var fields = function () { return [{ k: 'name', label: t('name'), required: true }, { k: 'kind', label: t('kind'), type: 'select', options: [['service', t('kind_service')], ['promo', t('kind_promo')]] },
        { k: 'lang', label: t('language'), type: 'select', options: [['ar', t('arabic')], ['en', t('english')]] }, { k: 'waTemplateName', label: t('wa_template'), hint: t('wa_template_hint'), ltr: true },
        { k: 'body', label: t('body'), type: 'textarea', required: true, validate: function (val) { return val.length > 1000 ? (ar() ? 'الحد الأقصى 1000 حرف' : 'Max 1000 characters') : ''; } }]; };
      var extra = '<div class="field full"><label>' + esc(t('variables')) + '</label><div class="chips">' + E.TEMPLATE_VARS.map(function (x) { return '<button type="button" class="chip" data-var="' + x + '">{{' + x + '}}</button>'; }).join('') + '</div></div>' +
        '<div class="field full"><label>' + esc(t('preview')) + '</label><div class="preview" id="pv"></div><div class="small muted" id="pvc"></div></div>';
      function onOpen(form) {
        var ta = $('[name=body]', form), kind = $('[name=kind]', form), lang = $('[name=lang]', form);
        function pv() {
          var body = E.renderTemplate(ta.value, { name: ar() ? 'محمد' : 'Mohammed', business: state.tenant.name, item: ar() ? 'تأمين مركبة' : 'Car insurance', number: 'POL-1024', expiry: E.addDaysISO(E.todayISO(), 14), days: 14, amount: '1,450', offer: ar() ? 'خصم 10%' : '10% off', offer_code: 'RENEW10', renew_link: (state.tenant.settings || {}).renewLink || 'https://…' });
          if (kind.value === 'promo') body += E.optOutFooter(lang.value, 'whatsapp');
          $('#pv', form).textContent = body; $('#pvc', form).textContent = body.length + (ar() ? ' حرف' : ' chars') + ' · SMS ≈ ' + Math.max(1, Math.ceil(body.length / (/[^\x00-\x7F]/.test(body) ? 67 : 153)));
        }
        $$('[data-var]', form).forEach(function (b) { b.onclick = function () { var s = ta.selectionStart || ta.value.length; ta.value = ta.value.slice(0, s) + '{{' + b.dataset.var + '}}' + ta.value.slice(ta.selectionEnd || s); ta.focus(); pv(); }; });
        ta.addEventListener('input', pv); kind.addEventListener('change', pv); lang.addEventListener('change', pv); pv();
      }
      v.innerHTML = head(t('nav_templates'), '<button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        '<div class="alert info" style="margin-bottom:14px">' + (ar() ? 'واتساب يتطلب قوالب معتمدة من Meta لإرسال رسائل تبدأ من النشاط التجاري. اكتب هنا نفس نص القالب المعتمد واسمه.' : 'WhatsApp requires Meta-approved templates for business-initiated messages. Use the same text and name as your approved template.') + '</div>' +
        U.table({ rows: list, cols: [{ label: t('name'), render: function (r) { return '<strong>' + esc(r.name) + '</strong>'; } }, { label: t('kind'), render: function (r) { return r.kind === 'promo' ? '<span class="badge gold">' + esc(t('kind_promo')) + '</span>' : '<span class="badge info">' + esc(t('kind_service')) + '</span>'; } },
          { label: t('language'), render: function (r) { return esc(r.lang === 'en' ? 'English' : 'العربية'); } }, { label: t('body'), render: function (r) { return '<span class="small">' + esc(String(r.body).slice(0, 70)) + '…</span>'; } }],
          actions: function () { return rowBtns([['edit', t('edit')], ['del', t('del')]]); } });
      $('#addBtn').onclick = function () { U.formModal({ title: t('add'), fields: fields(), extra: extra, value: { kind: 'service', lang: 'ar', body: '' }, onOpen: onOpen, onSave: function (val) { return S.add('templates', val).then(reload); } }); };
      bindActions(v, {
        edit: function (id) { var x = list.filter(function (y) { return y.id === id; })[0]; U.formModal({ title: t('edit'), fields: fields(), extra: extra, value: x, onOpen: onOpen, onSave: function (val) { return S.update('templates', id, val).then(reload); } }); },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) S.remove('templates', id).then(reload); }); }
      });
    });
  };

  /* offers (business → its own customers) */
  VIEWS.offers = function (v) {
    return S.list('offers').then(function (list) {
      var fields = function () { return [{ k: 'code', label: t('code'), required: true, ltr: true, max: 30, validate: function (val) { return /^[A-Za-z0-9_-]{3,30}$/.test(val) ? '' : (ar() ? 'حروف إنجليزية وأرقام فقط (3–30)' : 'Letters & digits only (3–30)'); } },
        { k: 'title', label: t('title'), required: true, hint: ar() ? 'يظهر في الرسالة مكان {{offer}}' : 'Inserted as {{offer}}' }, { k: 'discount', label: t('discount'), hint: '10% / 100 SAR' }, { k: 'validUntil', label: t('valid_until'), type: 'date' }, { k: 'active', label: t('enabled'), type: 'checkbox' }]; };
      v.innerHTML = head(t('nav_offers'), '<button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        U.table({ rows: list, cols: [{ label: t('code'), render: function (r) { return '<strong class="num">' + esc(r.code) + '</strong>'; } }, { label: t('title'), k: 'title' }, { label: t('discount'), k: 'discount' },
          { label: t('valid_until'), render: function (r) { return U.fmtDate(r.validUntil) + (r.validUntil && r.validUntil < E.todayISO() ? ' <span class="badge bad">' + esc(t('expired')) + '</span>' : ''); } },
          { label: t('status'), render: function (r) { return r.active ? '<span class="badge ok">' + esc(t('active')) + '</span>' : '<span class="badge">' + esc(t('no')) + '</span>'; } }],
          actions: function () { return rowBtns([['edit', t('edit')], ['del', t('del')]]); } });
      $('#addBtn').onclick = function () { U.formModal({ title: t('add'), fields: fields(), value: { active: true }, onSave: function (val) { val.code = val.code.toUpperCase(); return S.add('offers', val).then(reload); } }); };
      bindActions(v, {
        edit: function (id) { var x = list.filter(function (y) { return y.id === id; })[0]; U.formModal({ title: t('edit'), fields: fields(), value: x, onSave: function (val) { val.code = val.code.toUpperCase(); return S.update('offers', id, val).then(reload); } }); },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) S.remove('offers', id).then(reload); }); }
      });
    });
  };

  /* campaigns */
  VIEWS.campaigns = function (v) {
    return Promise.all([S.list('campaigns'), S.list('templates'), S.list('offers'), S.list('customers')]).then(function (r) {
      var list = r[0], tpls = r[1], offs = r[2], cus = r[3], tm = custMap(tpls);
      var tags = {}; cus.forEach(function (c) { (c.tags || []).forEach(function (x) { tags[x] = 1; }); });
      var eligible = cus.filter(function (c) { return c.marketingConsent && !c.optedOut; }).length;
      var fields = function () { return [{ k: 'name', label: t('campaign'), required: true },
        { k: 'templateId', label: t('template'), type: 'select', required: true, options: [['', '—']].concat(tpls.map(function (x) { return [x.id, x.name]; })) },
        { k: 'offerId', label: t('offer'), type: 'select', options: [['', t('none')]].concat(offs.map(function (x) { return [x.id, x.code + ' — ' + x.title]; })) },
        { k: 'tag', label: t('audience_tag'), type: 'select', options: [['all', t('all')]].concat(Object.keys(tags).map(function (x) { return [x, x]; })) },
        { k: 'channel', label: t('channel'), type: 'select', options: chOpts(false) },
        { k: 'scheduledAt', label: t('schedule'), type: 'date', hint: ar() ? 'اتركه فارغاً للحفظ كمسودة' : 'Leave empty to keep as draft' }]; };
      v.innerHTML = head(t('nav_campaigns'), '<button class="btn" id="addBtn">+ ' + esc(t('add')) + '</button>') +
        '<div class="alert warn" style="margin-bottom:14px">' + (ar() ? 'الحملات التسويقية تُرسل فقط للعملاء الموافقين (' : 'Campaigns go only to consenting customers (') + '<span class="num">' + eligible + '</span>' + (ar() ? ' عميل)، ويُضاف تلقائياً خيار إلغاء الاشتراك، ولا تُرسل بين 8 مساءً و9 صباحاً.' : ' customers), with an automatic opt-out line, never between 8 PM and 9 AM.') + '</div>' +
        U.table({ rows: list, cols: [{ label: t('campaign'), render: function (r) { return '<strong>' + esc(r.name) + '</strong>'; } }, { label: t('template'), render: function (r) { return esc((tm[r.templateId] || {}).name || '—'); } },
          { label: t('audience'), render: function (r) { return esc(r.tag === 'all' || !r.tag ? t('all') : r.tag); } }, { label: t('status'), render: function (r) { return statusBadge(r.status) + (r.stats ? ' <span class="small muted num">' + r.stats.sent + ' ✓ · ' + r.stats.skipped + ' ⨯</span>' : ''); } },
          { label: t('schedule'), render: function (r) { return U.fmtDate(r.sentAt || r.scheduledAt, !!r.sentAt); } }],
          actions: function (r) { return rowBtns((r.status !== 'sent' ? [['send', t('send_now')], ['edit', t('edit')]] : []).concat([['del', t('del')]])); } });
      function prep(val) { val.status = val.scheduledAt ? 'scheduled' : 'draft'; return val; }
      $('#addBtn').onclick = function () { U.formModal({ title: t('add'), fields: fields(), value: { tag: 'all', channel: 'whatsapp' }, onSave: function (val) { return S.add('campaigns', prep(val)).then(reload); } }); };
      bindActions(v, {
        edit: function (id) { var x = list.filter(function (y) { return y.id === id; })[0]; U.formModal({ title: t('edit'), fields: fields(), value: x, onSave: function (val) { return S.update('campaigns', id, prep(val)).then(reload); } }); },
        send: function (id, b) {
          U.confirm(ar() ? 'إرسال الحملة الآن للعملاء الموافقين؟' : 'Send this campaign now to consenting customers?').then(function (ok) {
            if (!ok) return; U.busy(b, true);
            S.sendCampaign(id).then(function (res) { U.toast(t('run_result', { n: res.created, s: (res.skipped || []).length }), 'ok'); refreshTenant().then(reload); }).catch(function (e) { U.busy(b, false); U.toast(U.humanError(e), 'bad'); });
          });
        },
        del: function (id) { U.confirm(t('confirm_delete'), true).then(function (ok) { if (ok) S.remove('campaigns', id).then(reload); }); }
      });
    });
  };

  /* messages */
  VIEWS.messages = function (v) {
    return S.list('messages').then(function (list) {
      var q = '';
      v.innerHTML = head(t('nav_messages') + ' (' + list.length + ')', '<button class="btn ghost sm" id="exp">' + esc(t('export_csv')) + '</button>') +
        '<div class="toolbar"><input class="input" type="search" id="q" placeholder="' + esc(t('search')) + '" aria-label="' + esc(t('search')) + '"></div><div id="tbl"></div>';
      function draw() {
        var rows = list.filter(function (m) { return !q || (m.customerName + ' ' + m.to + ' ' + m.body).toLowerCase().indexOf(q) !== -1; });
        $('#tbl').innerHTML = U.table({ rows: rows.slice(0, 300), cols: [
          { label: t('date'), render: function (r) { return U.fmtDate(r.createdAt, true); } }, { label: t('customer'), render: function (r) { return esc(r.customerName) + '<div class="small muted num">+' + esc(r.to) + '</div>'; } },
          { label: t('channel'), render: function (r) { return esc(t(r.channel)) + ' · ' + (r.kind === 'promo' ? '<span class="badge gold">' + esc(t('kind_promo')) + '</span>' : '<span class="badge info">' + esc(t('kind_service')) + '</span>'); } },
          { label: t('status'), render: function (r) { return statusBadge(r.status) + (r.error ? '<div class="small" style="color:var(--bad)">' + esc(r.error) + '</div>' : ''); } }
        ], actions: function () { return rowBtns([['view', t('view')]]); } });
      }
      draw();
      $('#q').addEventListener('input', function () { q = this.value.trim().toLowerCase(); draw(); });
      $('#exp').onclick = function () { U.download('dayem-messages-' + E.todayISO() + '.csv', U.toCSV(list, ['createdAt', 'customerName', 'to', 'channel', 'kind', 'status', 'body'])); };
      bindActions(v, { view: function (id) { var m = list.filter(function (x) { return x.id === id; })[0]; U.modal({ title: m.customerName, body: '<div class="preview" dir="auto">' + esc(m.body) + '</div><p class="small muted" style="margin-top:12px">' + U.fmtDate(m.createdAt, true) + ' · ' + esc(t(m.channel)) + (m.simulated ? ' · DEMO' : '') + '</p>' }); } });
    });
  };

  /* billing */
  VIEWS.billing = function (v) {
    return Promise.all([S.myInvoices(), S.myPayments(), S.publicSettings()]).then(function (r) {
      var inv = r[0], pays = r[1].filter(function (p) { return p.status === 'pending'; }), ps = r[2] || {}, tn = state.tenant, p = plan(), cycle = 'monthly';
      var mk = E.monthKey(E.todayISO()), used = Number((tn.usage || {})[mk] || 0);
      v.innerHTML = '<div class="two"><div class="card"><h3>' + esc(t('current_plan')) + '</h3><div class="row between"><div><div style="font-size:1.4em;font-weight:700">' + esc(pName(p)) + '</div>' + statusBadge(tn.status) +
        '</div><div class="center small muted">' + (tn.status === 'trial' ? esc(t('trial_ends')) + '<br>' + U.fmtDate(tn.trialEnds) : esc(t('renews_on')) + '<br>' + U.fmtDate(tn.paidUntil)) + '</div></div>' +
        '<div style="margin-top:14px" class="small">' + esc(t('usage')) + ': <span class="num">' + used + ' / ' + (p.messageQuota || 0) + '</span></div><div class="meter" style="margin-top:6px"><i style="width:' + Math.min(100, p.messageQuota ? used / p.messageQuota * 100 : 0) + '%"></i></div></div>' +
        '<div class="card">' + (pays.length ? '<h3>' + esc(t('pending_transfers')) + '</h3>' + pays.map(function (x) { return '<div class="alert warn" style="margin-bottom:8px">' + U.money(x.amount) + ' · <span class="num">' + esc(x.ref) + '</span><div class="small">' + esc(ps.bankName || '') + ' · IBAN <span class="num">' + esc(ps.iban || '') + '</span></div></div>'; }).join('') : '<h3>' + esc(t('payment_methods')) + '</h3><p class="muted small">' + esc(t('card')) + ' · ' + esc(t('applepay')) + ' · ' + esc(t('stcpay')) + ' · ' + esc(t('bank_transfer')) + '</p><p class="small muted">' + (ar() ? 'جميع الأسعار بالريال السعودي وتُضاف ضريبة القيمة المضافة 15%. تصدر فاتورة ضريبية متوافقة مع هيئة الزكاة والضريبة والجمارك لكل دفعة.' : 'Prices in SAR, plus 15% VAT. A ZATCA-compliant tax invoice is issued for every payment.') + '</p>') + '</div></div>' +
        '<div class="section-head" style="margin-top:22px"><h2>' + esc(t('change_plan')) + '</h2><div class="seg" role="group"><button data-c="monthly" class="on">' + esc(t('monthly')) + '</button><button data-c="yearly">' + esc(t('yearly')) + ' · ' + esc(t('save_2m')) + '</button></div></div><div id="plans" class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"></div>' +
        '<div class="section-head" style="margin-top:22px"><h2>' + esc(t('invoices')) + '</h2></div>' +
        U.table({ rows: inv, cols: [{ label: t('invoice_no'), render: function (r) { return '<strong class="num">' + esc(r.number) + '</strong>' + (r.type === 'credit' ? ' <span class="badge bad">' + esc(t('credit_note')) + '</span>' : ''); } },
          { label: t('date'), render: function (r) { return U.fmtDate(r.issuedAt); } }, { label: t('total'), render: function (r) { return U.money(r.total); } }, { label: t('status'), render: function (r) { return statusBadge(r.status); } }],
          actions: function (r) { return '<a class="btn ghost sm" href="invoice.html?id=' + encodeURIComponent(r.id) + '" target="_blank" rel="noopener">' + esc(t('view')) + '</a>'; } });
      function drawPlans() {
        $('#plans').innerHTML = state.plans.map(function (x) {
          var price = cycle === 'yearly' ? x.priceYearly : x.priceMonthly, cur = x.id === tn.plan && tn.status === 'active';
          return '<div class="card" style="' + (x.popular ? 'border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-50)' : '') + '"><div class="row between"><h3 style="margin:0">' + esc(pName(x)) + '</h3>' + (x.popular ? '<span class="badge gold">' + esc(t('popular')) + '</span>' : '') + '</div>' +
            '<div style="font-size:1.6em;font-weight:700;margin:8px 0">' + U.money(price) + ' <span class="small muted" style="font-weight:400">' + esc(cycle === 'yearly' ? t('per_year') : t('per_month')) + '</span></div>' +
            '<ul class="small" style="padding-inline-start:18px;margin:0 0 14px">' + String(ar() ? x.features : x.featuresEn || x.features).split('|').map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
            '<button class="btn block ' + (cur ? 'ghost' : '') + '" data-plan="' + esc(x.id) + '">' + esc(cur ? (ar() ? 'تجديد / تمديد' : 'Renew / extend') : (ar() ? 'اختر الباقة' : 'Choose plan')) + '</button></div>';
        }).join('');
        $$('[data-plan]', v).forEach(function (b) { b.onclick = function () { openCheckout(b.dataset.plan, cycle, ps); }; });
      }
      $$('.seg button', v).forEach(function (b) { b.onclick = function () { cycle = b.dataset.c; $$('.seg button', v).forEach(function (x) { x.classList.toggle('on', x === b); }); drawPlans(); }; });
      drawPlans();
    });
  };
  function openCheckout(planId, cycle, ps) {
    var methods = (ps && ps.methods) || { card: true, applepay: true, stcpay: true, bank: true };
    var mopts = [['card', t('card')], ['applepay', t('applepay')], ['stcpay', t('stcpay')], ['bank', t('bank_transfer')]].filter(function (m) { return methods[m[0]] !== false; });
    var body = document.createElement('div'); body.className = 'stack';
    body.innerHTML = '<div class="row" style="flex-wrap:nowrap;align-items:flex-end"><div class="field grow"><label for="pc">' + esc(t('promo_code')) + '</label><input class="input" id="pc" dir="ltr" autocomplete="off" style="text-transform:uppercase"></div><button class="btn ghost" id="pcBtn">' + esc(t('apply')) + '</button></div><div class="err" id="pcErr"></div>' +
      '<div id="sum" class="card" style="box-shadow:none;background:#f8fafb"></div><fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin-bottom:6px">' + esc(t('pay_method')) + '</legend>' +
      mopts.map(function (m, i) { return '<label class="check" style="padding:10px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px"><input type="radio" name="pm" value="' + m[0] + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(m[1]) + '</span></label>'; }).join('') +
      '</fieldset><div id="pmNote" class="small muted"></div><div class="mysr-form"></div>';
    var code = '', q = null;
    function note() { var m = $('[name=pm]:checked', body).value; $('#pmNote', body).textContent = m === 'bank' ? t('bank_note') : (S.mode === 'demo' ? t('demo_pay_note') : ''); }
    function refresh() {
      $('#sum', body).innerHTML = '<p class="muted">' + esc(t('loading')) + '</p>';
      return S.quote(planId, cycle, code).then(function (r) {
        q = r; $('#pcErr', body).textContent = code && r.promoError ? t(r.promoError) : '';
        if (code && !r.promoError) U.toast(t('promo_applied'), 'ok');
        $('#sum', body).innerHTML = line(t('plan'), esc(pName(state.plans.filter(function (p) { return p.id === planId; })[0])) + ' · ' + esc(t(cycle))) + line(ar() ? 'السعر' : 'Price', U.money(r.base)) +
          (r.discount ? line(t('discount') + ' (' + esc(r.promoCode) + ')', '−' + U.money(r.discount)) : '') + line(t('subtotal'), U.money(r.net)) + line(t('vat') + ' <span class="num">' + r.vatRate + '%</span>', U.money(r.vat)) +
          '<div class="row between" style="font-size:1.15em;font-weight:700;border-top:1px solid var(--line);padding-top:8px;margin-top:6px"><span>' + esc(t('total')) + '</span>' + U.money(r.total) + '</div>';
      }).catch(function (e) { $('#sum', body).innerHTML = '<div class="alert bad">' + esc(U.humanError(e)) + '</div>'; });
    }
    function line(a, b) { return '<div class="row between small" style="padding:3px 0"><span>' + a + '</span>' + b + '</div>'; }
    var m = U.modal({ title: t('change_plan'), body: body, actions: [{ label: t('cancel'), cls: 'ghost', onClick: function (b, c) { c(); } }, { label: t('pay'), cls: 'gold', onClick: function (b, c) {
      if (!q) return; if (code && q.promoError) { $('#pcErr', body).textContent = t(q.promoError); return; }
      var method = $('[name=pm]:checked', body).value; U.busy(b, true);
      S.checkout({ planId: planId, cycle: cycle, promoCode: code && !q.promoError ? code : '', method: method }).then(function (res) {
        if (res.status === 'redirect') { U.busy(b, false); b.remove(); mountMoyasar(res.moyasar, body); return; }
        c(); U.toast(res.status === 'paid' ? t('payment_ok') : t('payment_pending'), 'ok');
        refreshTenant().then(reload);
        if (res.invoice) window.open('invoice.html?id=' + encodeURIComponent(res.invoice.id), '_blank', 'noopener');
      }).catch(function (e) { U.busy(b, false); U.toast(U.humanError(e), 'bad'); });
    } }] });
    $('#pcBtn', body).onclick = function () { code = $('#pc', body).value.trim().toUpperCase(); refresh(); };
    $('#pc', body).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#pcBtn', body).click(); } });
    $$('[name=pm]', body).forEach(function (r) { r.onchange = note; }); note(); refresh();
    return m;
  }
  /* Moyasar hosted form (firebase mode). Amount is fixed by the server. */
  function mountMoyasar(o, body) {
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.moyasar.com/mpf/1.15.0/moyasar.css'; document.head.appendChild(css);
    var s = document.createElement('script'); s.src = 'https://cdn.moyasar.com/mpf/1.15.0/moyasar.js';
    s.onload = function () {
      window.Moyasar.init({ element: '.mysr-form', amount: o.amount, currency: 'SAR', description: o.description, publishable_api_key: window.DAYEM_CONFIG.moyasarPublishableKey,
        callback_url: location.origin + location.pathname + '#billing', methods: o.methods, supported_networks: ['mada', 'visa', 'mastercard'], metadata: o.metadata, language: window.I18N.lang,
        apple_pay: { country: 'SA', label: 'Dayem', validate_merchant_url: 'https://api.moyasar.com/v1/applepay/initiate' } });
    };
    s.onerror = function () { U.toast(t('error_generic'), 'bad'); };
    document.body.appendChild(s);
  }
  function handleReturnFromPayment() {
    var p = new URLSearchParams(location.search), id = p.get('id');
    if (!id || S.mode === 'demo' || !p.get('status')) return Promise.resolve();
    history.replaceState(null, '', location.pathname + '#billing');
    return S.confirmPayment(id).then(function (r) { U.toast(r.status === 'paid' ? t('payment_ok') : (p.get('message') || t('failed')), r.status === 'paid' ? 'ok' : 'bad'); return refreshTenant(); })
      .catch(function (e) { U.toast(U.humanError(e), 'bad'); });
  }

  /* settings */
  VIEWS.settings = function (v) {
    var tn = state.tenant, pr = tn.profile || {}, st = tn.settings || {};
    var pf = [{ k: 'name', label: t('legal_name'), required: true }, { k: 'nameEn', label: t('legal_name_en') }, { k: 'vatNumber', label: t('vat_number'), ltr: true, hint: ar() ? 'مطلوب لإصدار فاتورة ضريبية (B2B) باسم منشأتك' : 'Needed for a full (B2B) tax invoice in your name', validate: function (x) { var c = U.$('[name=country]', v).value; return x && c === 'SA' && !E.isValidSaudiVAT(x) ? t('invalid_vat') : ''; } },
      { k: 'cr', label: t('cr_number'), ltr: true }, { k: 'address', label: t('address') }, { k: 'city', label: t('city') }, { k: 'country', label: t('country'), type: 'select', options: window.Auth.COUNTRIES() }, { k: 'phone', label: t('phone'), type: 'tel' }, { k: 'email', label: t('email'), type: 'email' }];
    var hours = []; for (var h = 0; h < 24; h++) hours.push([String(h), (h < 10 ? '0' : '') + h + ':00']);
    var sf = [{ k: 'waNumber', label: t('wa_number'), type: 'tel' }, { k: 'smsSender', label: t('sms_sender'), ltr: true, max: 11 }, { k: 'smsSenderPromo', label: t('sms_sender') + ' (AD)', ltr: true, max: 11, hint: t('sms_sender_hint'), validate: function (x) { return x && !/-AD$/i.test(x) ? t('sms_sender_hint') : ''; } },
      { k: 'renewLink', label: t('renew_link'), ltr: true, validate: function (x) { return x && !/^https:\/\/\S+$/.test(x) ? (ar() ? 'يجب أن يبدأ بـ https://' : 'Must start with https://') : ''; } },
      { k: 'quietStart', label: t('quiet') + ' — ' + t('quiet_from'), type: 'select', options: hours }, { k: 'quietEnd', label: t('quiet_to'), type: 'select', options: hours }];
    v.innerHTML = '<div class="two"><form class="card" id="pf" novalidate><h3>' + esc(t('company_profile')) + '</h3><div class="grid-form">' + pf.map(function (f) { return U.fieldHTML(f, pr[f.k]); }).join('') + '</div><div class="row" style="margin-top:14px"><button class="btn">' + esc(t('save')) + '</button></div></form>' +
      '<form class="card" id="sf" novalidate><h3>' + esc(t('sending')) + '</h3><div class="grid-form">' + sf.map(function (f) { return U.fieldHTML(f, st[f.k] != null ? String(st[f.k]) : (f.k === 'quietStart' ? '20' : f.k === 'quietEnd' ? '9' : '')); }).join('') + '</div><div class="row" style="margin-top:14px"><button class="btn">' + esc(t('save')) + '</button></div></form></div>' +
      '<div class="card" style="margin-top:16px"><h3>' + esc(t('compliance')) + '</h3><p class="small muted">' + (ar() ? 'نلتزم بنظام حماية البيانات الشخصية السعودي (PDPL): يمكنك تصدير جميع بياناتك، وحذف أي عميل مع كامل سجلاته، وطلب حذف حسابك.' : 'Aligned with the Saudi PDPL: export all your data, erase any customer with all records, or request account deletion.') + '</p><div class="row"><button class="btn ghost" id="expAll">' + esc(t('export_all')) + '</button><a class="btn ghost" href="mailto:' + esc((window.DAYEM_CONFIG || {}).supportEmail) + '?subject=Account%20deletion%20request">' + esc(t('delete_account')) + '</a>' + (S.mode === 'demo' ? '<button class="btn danger" id="resetDemo">' + esc(t('reset_demo')) + '</button>' : '') + '</div></div>';
    $('#pf').addEventListener('submit', function (e) { e.preventDefault(); var val = U.readForm(this, pf); if (!val) return; var b = $('button', this); U.busy(b, true); S.updateTenant({ profile: val }).then(refreshTenant).then(function () { U.busy(b, false); U.toast(t('saved'), 'ok'); }).catch(function (er) { U.busy(b, false); U.toast(U.humanError(er), 'bad'); }); });
    $('#sf').addEventListener('submit', function (e) { e.preventDefault(); var val = U.readForm(this, sf); if (!val) return; val.quietStart = Number(val.quietStart); val.quietEnd = Number(val.quietEnd); var b = $('button', this); U.busy(b, true); S.updateTenant({ settings: val }).then(refreshTenant).then(function () { U.busy(b, false); U.toast(t('saved'), 'ok'); }).catch(function (er) { U.busy(b, false); U.toast(U.humanError(er), 'bad'); }); });
    $('#expAll').onclick = function () { S.exportAll().then(function (d) { U.download('dayem-export-' + E.todayISO() + '.json', JSON.stringify(d, null, 2), 'application/json'); }).catch(function (e) { U.toast(U.humanError(e), 'bad'); }); };
    var rd = $('#resetDemo'); if (rd) rd.onclick = function () { U.confirm(t('reset_demo') + '?', true).then(function (ok) { if (ok) S.reset().then(function () { location.reload(); }); }); };
  };

  boot();
})();
