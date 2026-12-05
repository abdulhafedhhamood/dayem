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
        '<div class="stack"><button type="button" class="btn block social google" data-sso="google">' + GOOGLE_ICON + '<span>' + U.esc(t('sso_google')) + '</span></button>' +
        '<button type="button" class="btn block social apple" data-sso="apple">' + APPLE_ICON + '<span>' + U.esc(t('sso_apple')) + '</span></button></div>' +
        '<div class="center muted small">— ' + U.esc(t('or_email')) + ' —</div>' +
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
      U.$$('[data-sso]').forEach(function (b) {
        b.onclick = function () {
          var all = U.$$('[data-sso]'); all.forEach(function (x) { x.disabled = true; }); U.$('#formErr').textContent = '';
          window.Store.socialSignIn(b.dataset.sso, isAdmin).then(function (s) {
            if (!s) return; // redirecting to Google / Apple
            if (isAdmin && s.role !== 'admin') { U.$('#formErr').textContent = t('not_admin'); all.forEach(function (x) { x.disabled = false; }); return window.Store.signOut(); }
            opts.onDone(s);
          }).catch(function (er) { all.forEach(function (x) { x.disabled = false; }); if (er && /popup-closed|cancelled-popup/.test(er.code || '')) return; U.$('#formErr').textContent = U.humanError(er); });
        };
      });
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
  // First sign-in with Google/Apple: collect business details, then create the tenant
  function onboard(session, onDone) {
    document.title = t('complete_profile') + ' — ' + t('brand');
    document.body.innerHTML = '<div class="auth-wrap"><div class="auth"><div class="row between" style="margin-bottom:18px">' + U.logo(t('tagline')) + '<button class="btn ghost sm lang" id="langBtn">' + (window.I18N.lang === 'ar' ? 'EN' : 'ع') + '</button></div>' +
      '<form class="card stack" id="ob" novalidate><h2 style="margin:0">' + U.esc(t('complete_profile')) + '</h2><p class="small muted" style="margin:0">' + U.esc(session.email || '') + '</p>' +
      U.fieldHTML({ k: 'businessName', label: t('business_name'), required: true }) + U.fieldHTML({ k: 'phone', label: t('phone'), type: 'tel', required: true }) +
      U.fieldHTML({ k: 'country', label: t('country'), type: 'select', options: COUNTRIES(), def: 'SA' }) +
      '<label class="check small"><input type="checkbox" id="agree"><span>' + U.esc(t('agree_terms')) + ' — <a href="terms.html" target="_blank" rel="noopener">' + (window.I18N.lang === 'ar' ? 'الشروط' : 'Terms') + '</a> · <a href="privacy.html" target="_blank" rel="noopener">' + (window.I18N.lang === 'ar' ? 'الخصوصية' : 'Privacy') + '</a></span></label><div class="err" id="agree_err"></div>' +
      '<div class="err" id="formErr" role="alert"></div><button class="btn block">' + U.esc(t('signup')) + '</button><button type="button" class="btn ghost sm" id="out">' + U.esc(t('logout')) + '</button></form></div></div>';
    U.$('#langBtn').onclick = function () { window.I18N.toggle(); onboard(session, onDone); };
    U.$('#out').onclick = function () { window.Store.signOut().then(function () { location.reload(); }); };
    U.$('#ob').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = U.readForm(this, [{ k: 'businessName', required: true }, { k: 'phone', type: 'tel', required: true }, { k: 'country' }]); if (!v) return;
      if (!U.$('#agree').checked) { U.$('#agree_err').textContent = t('required'); return; }
      var b = U.$('#ob button:not([type])'); U.busy(b, true);
      window.Store.completeOnboarding(v).then(onDone).catch(function (er) { U.busy(b, false); U.$('#formErr').textContent = U.humanError(er); });
    });
  }
  // Generic marks (not the official brand logos). For store review, swap in the official button assets from Google / Apple brand kits.
  var GOOGLE_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11h6" stroke="currentColor" stroke-width="2"/></svg>';
  var APPLE_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="13" r="7" fill="currentColor"/><path d="M12 6c0-2 1.5-3 3-3" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
  function COUNTRIES() {
    var ar = window.I18N.lang === 'ar';
    return [['SA', ar ? 'السعودية' : 'Saudi Arabia'], ['AE', ar ? 'الإمارات' : 'UAE'], ['KW', ar ? 'الكويت' : 'Kuwait'], ['QA', ar ? 'قطر' : 'Qatar'], ['BH', ar ? 'البحرين' : 'Bahrain'], ['OM', ar ? 'عُمان' : 'Oman'], ['EG', ar ? 'مصر' : 'Egypt'], ['JO', ar ? 'الأردن' : 'Jordan'], ['OTHER', ar ? 'أخرى' : 'Other']];
  }
  window.Auth = { render: render, onboard: onboard, COUNTRIES: COUNTRIES };
})();
