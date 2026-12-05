/* Login / signup screen shared by app.html and admin.html */
(function () {
  'use strict';
  var t = function (k) { return window.I18N.t(k); }, U = window.UI;

  function render(opts) {
    var isAdmin = opts.role === 'admin', demo = window.Store.mode === 'demo', mode = 'login';
    function draw() {
      var signup = mode === 'signup' && !isAdmin;
      document.title = (signup ? t('signup') : t('login')) + ' — ' + t('brand');
      document.body.innerHTML = '<div class="auth-wrap"><div class="auth"><div class="row between" style="margin-bottom:18px"><a href="index.html" aria-label="' + U.esc(t('brand')) + '">' + U.logo(isAdmin ? (window.I18N.lang === 'ar' ? 'لوحة الإدارة' : 'Admin') : t('tagline')) + '</a>' +
        '<button class="btn ghost sm lang" id="langBtn">' + (window.I18N.lang === 'ar' ? 'EN' : 'ع') + '</button></div>' +
        '<div class="card stack"><h2 style="margin:0">' + U.esc(signup ? t('signup') : t('login')) + '</h2>' +
        (demo ? '<div class="alert info small">' + U.esc(t('demo_mode')) + '</div><button class="btn gold block" id="demoBtn">' + U.esc(isAdmin ? t('demo_admin') : t('demo_enter')) + '</button><div class="center muted small">— ' + (window.I18N.lang === 'ar' ? 'أو' : 'or') + ' —</div>' : '') +
        '<form id="af" class="stack" novalidate>' +
        (signup ? U.fieldHTML({ k: 'businessName', label: t('business_name'), required: true }) + U.fieldHTML({ k: 'phone', label: t('phone'), type: 'tel', required: true }) +
          U.fieldHTML({ k: 'country', label: t('country'), type: 'select', options: COUNTRIES(), def: 'SA' }) : '') +
        U.fieldHTML({ k: 'email', label: t('email'), type: 'email', required: true }) + U.fieldHTML({ k: 'password', label: t('password'), type: 'password', required: !demo }) +
        (signup ? '<label class="check small"><input type="checkbox" id="agree"><span>' + U.esc(t('agree_terms')) + ' — <a href="terms.html" target="_blank" rel="noopener">' + (window.I18N.lang === 'ar' ? 'الشروط' : 'Terms') + '</a> · <a href="privacy.html" target="_blank" rel="noopener">' + (window.I18N.lang === 'ar' ? 'الخصوصية' : 'Privacy') + '</a></span></label><div class="err" id="agree_err"></div>' : '') +
        '<div class="err" id="formErr" role="alert"></div><button class="btn block" type="submit">' + U.esc(signup ? t('signup') : t('login')) + '</button></form>' +
        (!signup && !demo ? '<button class="btn ghost sm" id="forgot" type="button">' + U.esc(t('forgot')) + '</button>' : '') +
        (!isAdmin ? '<div class="center small">' + U.esc(signup ? t('have_account') : t('no_account')) + ' <a href="#" id="swap">' + U.esc(signup ? t('login') : t('signup')) + '</a></div>' : '') +
        '</div>' + (demo && !isAdmin ? '<p class="center small muted" style="margin-top:14px">demo@dayem.app</p>' : '') + (demo && isAdmin ? '<p class="center small muted" style="margin-top:14px">admin@dayem.app</p>' : '') + '</div></div>';
      U.$('#langBtn').onclick = function () { window.I18N.toggle(); draw(); };
      var sw = U.$('#swap'); if (sw) sw.onclick = function (e) { e.preventDefault(); mode = signup ? 'login' : 'signup'; draw(); };
      var db = U.$('#demoBtn'); if (db) db.onclick = function () { U.busy(db, true); window.Store.demoLogin(isAdmin ? 'admin' : 'owner').then(opts.onDone); };
      var fg = U.$('#forgot'); if (fg) fg.onclick = function () {
        var em = U.$('[name=email]').value.trim(); if (!window.DayemEngine.isValidEmail(em)) { U.$('#f_email_err').textContent = t('invalid_email'); return; }
        window.Store.resetPassword(em).then(function () { U.toast(window.I18N.lang === 'ar' ? 'أرسلنا رابط إعادة التعيين إلى بريدك' : 'Reset link sent to your email', 'ok'); }).catch(function (e) { U.toast(U.humanError(e), 'bad'); });
      };
      U.$('#af').addEventListener('submit', function (e) {
        e.preventDefault();
        var fields = [{ k: 'email', type: 'email', required: true }, { k: 'password', required: !demo, validate: function (v) { return !demo && v.length < 8 ? (window.I18N.lang === 'ar' ? '8 أحرف على الأقل' : 'At least 8 characters') : ''; } }];
        if (signup) fields = [{ k: 'businessName', required: true }, { k: 'phone', type: 'tel', required: true }, { k: 'country' }].concat(fields);
        var v = U.readForm(U.$('#af'), fields); if (!v) return;
        if (signup && !U.$('#agree').checked) { U.$('#agree_err').textContent = t('required'); return; }
        var btn = U.$('#af button[type=submit]'); U.busy(btn, true); U.$('#formErr').textContent = '';
        var p = signup ? window.Store.signUp(v) : window.Store.signIn(v.email, v.password);
        p.then(function (s) {
          if (isAdmin && s.role !== 'admin') { U.$('#formErr').textContent = t('not_admin'); U.busy(btn, false); return window.Store.signOut(); }
          opts.onDone(s);
        }).catch(function (er) { U.busy(btn, false); U.$('#formErr').textContent = U.humanError(er); });
      });
    }
    draw();
  }
  function COUNTRIES() {
    var ar = window.I18N.lang === 'ar';
    return [['SA', ar ? 'السعودية' : 'Saudi Arabia'], ['AE', ar ? 'الإمارات' : 'UAE'], ['KW', ar ? 'الكويت' : 'Kuwait'], ['QA', ar ? 'قطر' : 'Qatar'], ['BH', ar ? 'البحرين' : 'Bahrain'], ['OM', ar ? 'عُمان' : 'Oman'], ['EG', ar ? 'مصر' : 'Egypt'], ['JO', ar ? 'الأردن' : 'Jordan'], ['OTHER', ar ? 'أخرى' : 'Other']];
  }
  window.Auth = { render: render, COUNTRIES: COUNTRIES };
})();
