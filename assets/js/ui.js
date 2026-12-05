/* Dayem UI helpers — no dependencies */
(function () {
  'use strict';
  var t = function (k, v) { return window.I18N.t(k, v); };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var ICONS = {
    dashboard: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z',
    customers: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    contracts: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8zm2 16H8v-2h8zm0-4H8v-2h8zm-3-5V3.5L18.5 9z',
    rules: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1z',
    templates: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6zm8 5H6v-2h8zm4-6H6V6h12z',
    offers: 'M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58s1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41s-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z',
    campaigns: 'M18 11v2h4v-2zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z',
    messages: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5z',
    billing: 'M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16zm0-10H4V6h16z',
    settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    tenants: 'M12 7V3H2v18h20V7zM6 19H4v-2h2zm0-4H4v-2h2zm0-4H4V9h2zm0-4H4V5h2zm4 12H8v-2h2zm0-4H8v-2h2zm0-4H8V9h2zm0-4H8V5h2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8zm-2-8h-2v2h2zm0 4h-2v2h2z',
    plans: 'M12 2l-5.5 9h11zm5.5 11c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5zM3 21.5h8v-8H3z',
    audit: 'M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8z',
    menu: 'M3 18h18v-2H3zm0-5h18v-2H3zm0-7v2h18V6z', close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    logo: 'M12 3a9 9 0 1 0 9 9h-2.2A6.8 6.8 0 1 1 12 5.2zm0 4.2a4.8 4.8 0 1 0 4.8 4.8h-2.2a2.6 2.6 0 1 1-2.6-2.6zM14 3.2V9h5.8A9 9 0 0 0 14 3.2z'
  };
  function icon(n) { return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + (ICONS[n] || '') + '"/></svg>'; }
  function logo(sub) { return '<span class="logo"><span class="mark">' + icon('logo') + '</span><span>' + esc(t('brand')) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></span>'; }

  function locale() { return window.I18N.lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB'; }
  function money(n, noCur) {
    var s = Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return '<span class="num">' + s + (noCur ? '' : ' ' + (window.I18N.lang === 'ar' ? 'ر.س' : 'SAR')) + '</span>';
  }
  function fmtDate(iso, withTime) {
    if (!iso) return '—';
    var d = new Date(String(iso).length === 10 ? iso + 'T12:00:00Z' : iso);
    if (isNaN(d)) return esc(iso);
    var o = { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Riyadh' };
    if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return '<span class="num">' + esc(d.toLocaleString(locale(), o)) + '</span>';
  }

  /* toast */
  function toast(msg, type) {
    var box = $('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var el = document.createElement('div'); el.className = 'toast ' + (type || ''); el.textContent = msg; box.appendChild(el);
    setTimeout(function () { el.remove(); }, 3800);
  }
  function humanError(e) {
    var c = (e && (e.code || e.message)) || '';
    c = String(c).replace(/^functions\//, '');
    var map = { 'auth/invalid-credential': window.I18N.lang === 'ar' ? 'البريد أو كلمة المرور غير صحيحة' : 'Wrong email or password', 'auth/wrong-password': window.I18N.lang === 'ar' ? 'البريد أو كلمة المرور غير صحيحة' : 'Wrong email or password',
      'auth/email-already-in-use': window.I18N.lang === 'ar' ? 'البريد مسجل مسبقاً' : 'Email already registered', 'auth/weak-password': window.I18N.lang === 'ar' ? 'كلمة المرور ضعيفة (6 أحرف على الأقل)' : 'Password too weak (min 6 chars)',
      limit_customers: window.I18N.lang === 'ar' ? 'وصلت للحد الأقصى من العملاء في باقتك — قم بالترقية' : 'Customer limit reached for your plan — please upgrade',
      'auth/account-exists-with-different-credential': window.I18N.lang === 'ar' ? 'هذا البريد مسجل بطريقة دخول أخرى — ادخل بالطريقة السابقة' : 'This email already uses another sign-in method — use that one',
      'auth/unauthorized-domain': window.I18N.lang === 'ar' ? 'النطاق غير مصرح له في إعدادات Firebase' : 'Domain not authorized in Firebase settings',
      'auth/operation-not-allowed': window.I18N.lang === 'ar' ? 'طريقة الدخول هذه غير مفعلة بعد' : 'This sign-in method is not enabled yet',
      duplicate_code: window.I18N.lang === 'ar' ? 'الكود موجود مسبقاً' : 'Code already exists', forbidden: window.I18N.lang === 'ar' ? 'ليست لديك صلاحية' : 'Not allowed', 'permission-denied': window.I18N.lang === 'ar' ? 'ليست لديك صلاحية' : 'Not allowed' };
    if (map[c]) return map[c];
    if (window.I18N.dict.ar[c]) return t(c);
    if (!navigator.onLine) return t('offline');
    if (e && e.message && !/^[a-z_\/-]+$/.test(e.message)) return e.message;
    return t('error_generic');
  }

  /* modal */
  var lastFocus = null;
  function modal(o) {
    lastFocus = document.activeElement;
    var bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mdl-title"><header><h3 id="mdl-title"></h3><button class="btn ghost icon sm" data-x aria-label="' + esc(t('close')) + '">' + icon('close') + '</button></header><div class="body"></div><footer></footer></div>';
    $('#mdl-title', bg).textContent = o.title || '';
    var body = $('.body', bg); if (typeof o.body === 'string') body.innerHTML = o.body; else if (o.body) body.appendChild(o.body);
    var foot = $('footer', bg);
    (o.actions || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.cls || ''); b.textContent = a.label;
      b.addEventListener('click', function () { a.onClick && a.onClick(b, close); }); foot.appendChild(b);
    });
    if (!o.actions || !o.actions.length) foot.remove();
    function close() { bg.remove(); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); o.onClose && o.onClose(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    $('[data-x]', bg).addEventListener('click', close);
    bg.addEventListener('mousedown', function (e) { if (e.target === bg) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(bg); document.body.style.overflow = 'hidden';
    var f = $('input,select,textarea', body) || $('[data-x]', bg); setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 30);
    return { el: bg, body: body, close: close };
  }
  function confirmDialog(msg, danger) {
    return new Promise(function (res) {
      var done = false;
      modal({ title: t('confirm'), body: '<p>' + esc(msg) + '</p>', onClose: function () { if (!done) res(false); },
        actions: [{ label: t('cancel'), cls: 'ghost', onClick: function (b, c) { done = true; c(); res(false); } },
          { label: t('confirm'), cls: danger ? 'danger' : '', onClick: function (b, c) { done = true; c(); res(true); } }] });
    });
  }
  function busy(btn, on) { if (!btn) return; if (on) { btn.dataset.txt = btn.textContent; btn.disabled = true; btn.textContent = t('loading'); } else { btn.disabled = false; if (btn.dataset.txt) btn.textContent = btn.dataset.txt; } }

  /* forms */
  function fieldHTML(f, v) {
    var id = 'f_' + f.k, req = f.required ? ' required aria-required="true"' : '';
    var lab = '<label for="' + id + '">' + esc(f.label) + (f.required ? ' <span aria-hidden="true" style="color:var(--bad)">*</span>' : '') + '</label>';
    var hint = f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '';
    var cls = 'field' + (f.full || f.type === 'textarea' ? ' full' : '');
    if (v == null) v = f.def != null ? f.def : '';
    var input;
    if (f.type === 'checkbox') return '<div class="' + cls + ' full"><label class="check"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (v ? ' checked' : '') + '><span>' + esc(f.label) + '</span></label>' + hint + '</div>';
    if (f.type === 'select') input = '<select class="input" id="' + id + '" name="' + f.k + '"' + req + '>' + (f.options || []).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    else if (f.type === 'textarea') input = '<textarea class="input" id="' + id + '" name="' + f.k + '"' + req + (f.dir ? ' dir="' + f.dir + '"' : '') + '>' + esc(v) + '</textarea>';
    else {
      var type = { tel: 'tel', email: 'email', date: 'date', number: 'number', password: 'password' }[f.type] || 'text';
      if (f.type === 'tags' && Array.isArray(v)) v = v.join(', ');
      input = '<input class="input" type="' + type + '" id="' + id + '" name="' + f.k + '" value="' + esc(v) + '"' + req + (f.type === 'tel' ? ' inputmode="tel" dir="ltr" autocomplete="tel"' : '') + (f.type === 'email' ? ' dir="ltr" autocomplete="email"' : '') + (f.type === 'number' ? ' inputmode="decimal" step="' + (f.step || 'any') + '" min="' + (f.min != null ? f.min : '') + '"' : '') + (f.ltr ? ' dir="ltr"' : '') + (f.max ? ' maxlength="' + f.max + '"' : '') + '>';
    }
    return '<div class="' + cls + '">' + lab + input + hint + '<div class="err" id="' + id + '_err"></div></div>';
  }
  function readForm(root, fields) {
    var E = window.DayemEngine, out = {}, ok = true;
    fields.forEach(function (f) {
      var el = $('[name="' + f.k + '"]', root); if (!el) return;
      var errEl = $('#f_' + f.k + '_err', root), msg = '';
      var v = f.type === 'checkbox' ? el.checked : String(el.value).trim();
      if (f.type === 'number' && v !== '') { v = Number(v); if (isNaN(v) || (f.min != null && v < f.min)) msg = t('invalid_number'); }
      if (f.type === 'tags') v = v ? v.split(/[,،]/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
      if (!msg && f.required && (v === '' || (Array.isArray(v) && !v.length))) msg = t('required');
      if (!msg && v !== '' && f.type === 'tel') { var n = E.normalizePhone(v); if (!n) msg = t('invalid_phone'); else v = n; }
      if (!msg && v !== '' && f.type === 'email' && !E.isValidEmail(v)) msg = t('invalid_email');
      if (!msg && v !== '' && f.type === 'date' && !E.isValidISODate(v)) msg = t('invalid_date');
      if (!msg && f.validate) msg = f.validate(v, root) || '';
      if (errEl) errEl.textContent = msg;
      el.classList.toggle('invalid', !!msg); el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) { if (ok) el.focus(); ok = false; }
      out[f.k] = v;
    });
    return ok ? out : null;
  }
  function formModal(o) {
    var form = document.createElement('form'); form.className = 'grid-form'; form.noValidate = true;
    form.innerHTML = o.fields.map(function (f) { return fieldHTML(f, o.value ? o.value[f.k] : undefined); }).join('') + (o.extra || '');
    var m;
    function submit(btn) {
      var v = readForm(form, o.fields); if (!v) return;
      busy(btn, true);
      Promise.resolve(o.onSave(v)).then(function () { busy(btn, false); m.close(); toast(o.okMsg || t('saved'), 'ok'); })
        .catch(function (e) { busy(btn, false); console.error(e); toast(humanError(e), 'bad'); });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); submit($('footer .btn:last-child', m.el)); });
    m = modal({ title: o.title, body: form, actions: [{ label: t('cancel'), cls: 'ghost', onClick: function (b, c) { c(); } }, { label: o.saveLabel || t('save'), onClick: function (b) { submit(b); } }] });
    if (o.onOpen) o.onOpen(form, m);
    return m;
  }

  /* tables */
  function table(o) {
    if (!o.rows.length) return '<div class="card empty">' + esc(o.empty || t('no_data')) + '</div>';
    var h = '<div class="table-wrap"><table class="t"><thead><tr>' + o.cols.map(function (c) { return '<th scope="col">' + esc(c.label) + '</th>'; }).join('') + (o.actions ? '<th><span class="sr">' + esc(t('actions')) + '</span></th>' : '') + '</tr></thead><tbody>';
    o.rows.forEach(function (r) {
      h += '<tr data-id="' + esc(r.id) + '">' + o.cols.map(function (c) { var v = c.render ? c.render(r) : esc(r[c.k]); return '<td data-label="' + esc(c.label) + '">' + (v === '' || v == null ? '—' : v) + '</td>'; }).join('');
      if (o.actions) h += '<td class="actions">' + o.actions(r) + '</td>';
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  }

  /* CSV */
  function toCSV(rows, cols) {
    var q = function (v) { v = Array.isArray(v) ? v.join(';') : (v == null ? '' : String(v)); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    return '﻿' + [cols.map(q).join(',')].concat(rows.map(function (r) { return cols.map(function (c) { return q(r[c]); }).join(','); })).join('\r\n');
  }
  function parseCSV(text) {
    text = String(text).replace(/^﻿/, '');
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row); row = []; }
      else cur += ch;
    }
    row.push(cur); if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row);
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    return rows.slice(1).map(function (r) { var o = {}; head.forEach(function (h, i) { o[h] = (r[i] || '').trim(); }); return o; });
  }
  function download(name, text, type) {
    var b = new Blob([text], { type: type || 'text/csv;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* shell */
  function shell(o) {
    document.body.innerHTML = '<div class="shell"><aside class="side" id="side" aria-label="Main">' + '<div class="logo-wrap">' + logo(o.sub) + '</div><nav>' +
      o.nav.map(function (n) { return '<a href="#' + n.id + '" data-nav="' + n.id + '">' + icon(n.icon) + '<span>' + esc(t(n.label)) + '</span></a>'; }).join('') +
      '</nav><div class="foot"><div id="who" class="small"></div><button class="btn ghost sm" style="color:#cddde2;border-color:rgba(255,255,255,.2);margin-top:8px" id="logout">' + esc(t('logout')) + '</button></div></aside>' +
      '<div class="scrim" id="scrim"></div><div class="main"><header class="topbar"><button class="btn ghost icon menu-btn" id="menuBtn" aria-label="Menu" aria-controls="side">' + icon('menu') + '</button><h1 id="pageTitle"></h1><span class="grow"></span>' +
      (o.demo ? '<span class="badge gold hide-sm" title="' + esc(t('demo_mode')) + '">DEMO</span>' : '') +
      '<button class="btn ghost sm lang" id="langBtn">' + (window.I18N.lang === 'ar' ? 'EN' : 'ع') + '</button></header>' +
      (o.demo ? '<div class="alert warn no-print" style="border-radius:0;border-width:0 0 1px">' + esc(t('demo_mode')) + '</div>' : '') +
      '<main class="content" id="view" tabindex="-1"></main></div></div>';
    $('#menuBtn').onclick = function () { document.body.classList.toggle('nav-open'); };
    $('#scrim').onclick = function () { document.body.classList.remove('nav-open'); };
    $('#langBtn').onclick = function () { window.I18N.toggle(); };
    $$('.side nav a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('nav-open'); }); });
  }
  function setActive(id, title) {
    $$('.side nav a').forEach(function (a) { var on = a.dataset.nav === id; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('#pageTitle').textContent = title; document.title = title + ' — ' + t('brand');
  }

  window.UI = { esc: esc, $: $, $$: $$, icon: icon, logo: logo, money: money, fmtDate: fmtDate, toast: toast, humanError: humanError, modal: modal, confirm: confirmDialog, busy: busy,
    fieldHTML: fieldHTML, readForm: readForm, formModal: formModal, table: table, toCSV: toCSV, parseCSV: parseCSV, download: download, shell: shell, setActive: setActive };
  window.addEventListener('error', function (e) { console.error(e.error || e.message); });
  window.addEventListener('unhandledrejection', function (e) { console.error(e.reason); });
})();
