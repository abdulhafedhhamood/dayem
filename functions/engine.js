/*!
 * Dayem shared engine — runs in the browser AND in Firebase Cloud Functions.
 * Pure functions only: no DOM, no network, no storage.
 * Keep a copy at functions/engine.js (firebase.json predeploy copies it).
 */
(function (root) {
  'use strict';

  var TZ = 'Asia/Riyadh';
  var DAY = 86400000;

  /* ---------------- money & VAT ---------------- */
  function round2(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }
  function vatRateFor(country, settings) {
    var rates = (settings && settings.vatRates) || {};
    if (country && rates[country] != null) return Number(rates[country]);
    if (rates['default'] != null) return Number(rates['default']);
    return 15;
  }

  /* ---------------- dates (Riyadh time by default) ---------------- */
  function parts(date, tz) {
    var f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
    var o = {};
    f.formatToParts(date || new Date()).forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  function todayISO(date, tz) { var p = parts(date, tz); return p.year + '-' + p.month + '-' + p.day; }
  function hourIn(date, tz) { return Number(parts(date, tz).hour) % 24; }
  function isoToUTC(iso) { var a = String(iso).slice(0, 10).split('-'); return Date.UTC(+a[0], +a[1] - 1, +a[2]); }
  function daysBetween(fromISO, toISO) { return Math.round((isoToUTC(toISO) - isoToUTC(fromISO)) / DAY); }
  function addDaysISO(iso, n) { return new Date(isoToUTC(iso) + n * DAY).toISOString().slice(0, 10); }
  function addMonthsISO(iso, n) {
    var d = new Date(isoToUTC(iso)); var day = d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
    var last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
    return d.toISOString().slice(0, 10);
  }
  function isValidISODate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(isoToUTC(s)) && new Date(isoToUTC(s)).toISOString().slice(0, 10) === s; }

  /* ---------------- phones ---------------- */
  // Returns E.164 digits without "+" (e.g. 966512345678) or '' if invalid.
  function normalizePhone(raw, defaultCC) {
    var cc = String(defaultCC || '966');
    var s = String(raw || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[^\d+]/g, '');
    if (s.indexOf('+') === 0) s = s.slice(1);
    else if (s.indexOf('00') === 0) s = s.slice(2);
    else if (s.indexOf('0') === 0) s = cc + s.slice(1);
    else if (s.length <= 9) s = cc + s;
    if (!/^\d{8,15}$/.test(s)) return '';
    if (s.indexOf('966') === 0 && !/^9665\d{8}$/.test(s) && !/^9661\d{7,8}$/.test(s)) return '';
    return s;
  }
  function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '')); }
  // Saudi VAT number: 15 digits, starts and ends with 3
  function isValidSaudiVAT(v) { return /^3\d{13}3$/.test(String(v || '')); }

  /* ---------------- templates ---------------- */
  function renderTemplate(body, vars) {
    return String(body || '').replace(/\{\{\s*([a-zA-Z_]+)\s*\}\}/g, function (m, k) {
      return vars && vars[k] != null && vars[k] !== '' ? String(vars[k]) : '';
    }).replace(/[ \t]{2,}/g, ' ').trim();
  }
  var TEMPLATE_VARS = ['name', 'business', 'item', 'number', 'expiry', 'days', 'amount', 'offer', 'offer_code', 'renew_link'];

  /* ---------------- opt-out (CST / PDPL) ---------------- */
  var STOP_WORDS = ['stop', 'unsubscribe', 'cancel', 'end', 'quit', 'إيقاف', 'ايقاف', 'الغاء', 'إلغاء', 'توقف', 'وقف'];
  function isStopKeyword(text) {
    var t = String(text || '').trim().toLowerCase().replace(/[.!؟?]/g, '');
    return STOP_WORDS.indexOf(t) !== -1;
  }
  function optOutFooter(lang, channel) {
    if (channel === 'sms') return lang === 'en' ? '\nReply STOP to opt out' : '\nلإلغاء الاشتراك أرسل: إيقاف';
    return lang === 'en' ? '\nReply STOP to stop offers' : '\nلإيقاف العروض أرسل: إيقاف';
  }

  /* ---------------- quiet hours ---------------- */
  // Promotional messages in KSA are restricted to daytime (default 09:00–20:00 Riyadh).
  function isQuietHour(hour, start, end) {
    start = Number(start); end = Number(end);
    if (start === end) return false;
    return start > end ? (hour >= start || hour < end) : (hour >= start && hour < end);
  }

  /* ---------------- reminders ---------------- */
  /**
   * Work out which reminder messages are due.
   * input: { today, hour, tenant, customers[], contracts[], rules[], templates[], offers[], sentKeys{}, usedThisMonth, quota }
   * returns { due: [message], skipped: [{key, reason}] }
   */
  function computeDueReminders(input) {
    var today = input.today, hour = input.hour;
    var tenant = input.tenant || {}, settings = tenant.settings || {};
    var cust = indexBy(input.customers), tpl = indexBy(input.templates), off = indexBy(input.offers);
    var sent = input.sentKeys || {};
    var left = Math.max(0, Number(input.quota || 0) - Number(input.usedThisMonth || 0));
    var due = [], skipped = [];
    (input.rules || []).filter(function (r) { return r.active !== false; }).forEach(function (rule) {
      var t = tpl[rule.templateId];
      (input.contracts || []).forEach(function (c) {
        if (!c.endDate || c.status === 'cancelled' || c.status === 'renewed') return;
        if (rule.category && rule.category !== 'all' && rule.category !== c.category) return;
        var daysLeft = daysBetween(today, c.endDate);
        var target = Number(rule.daysBefore);
        // Due on the target day; catch-up for up to 2 days if a run was missed.
        if (!(daysLeft <= target && daysLeft >= Math.max(0, target - 2))) return;
        var key = [c.id, rule.id, c.endDate].join('_');
        if (sent[key]) return;
        var customer = cust[c.customerId];
        var why = blockReason(customer, t, rule, settings, hour);
        if (why) { skipped.push({ key: key, reason: why, contractId: c.id }); return; }
        if (left <= 0) { skipped.push({ key: key, reason: 'quota', contractId: c.id }); return; }
        var offer = rule.offerId ? off[rule.offerId] : null;
        var channels = rule.channel === 'both' ? ['whatsapp', 'sms'] : [rule.channel || 'whatsapp'];
        channels.forEach(function (ch) {
          if (left <= 0) return;
          left--;
          due.push(buildMessage({ key: key + (channels.length > 1 ? '_' + ch : ''), channel: ch, kind: t.kind || 'service', customer: customer, template: t, tenant: tenant, contract: c, offer: offer, daysLeft: daysLeft, source: 'rule', sourceId: rule.id }));
        });
      });
    });
    return { due: due, skipped: skipped };
  }

  /** Campaign audience → messages (promotional, consent required). */
  function computeCampaign(input) {
    var camp = input.campaign, t = input.template, tenant = input.tenant || {}, settings = tenant.settings || {};
    var offer = input.offer || null;
    var left = Math.max(0, Number(input.quota || 0) - Number(input.usedThisMonth || 0));
    var due = [], skipped = [];
    (input.customers || []).forEach(function (cu) {
      if (camp.tag && camp.tag !== 'all' && (cu.tags || []).indexOf(camp.tag) === -1) return;
      var key = camp.id + '_' + cu.id;
      var why = blockReason(cu, t, { channel: camp.channel }, settings, input.hour);
      if (why) { skipped.push({ key: key, reason: why, customerId: cu.id }); return; }
      if (left <= 0) { skipped.push({ key: key, reason: 'quota', customerId: cu.id }); return; }
      left--;
      due.push(buildMessage({ key: key, channel: camp.channel || 'whatsapp', kind: 'promo', customer: cu, template: t, tenant: tenant, offer: offer, source: 'campaign', sourceId: camp.id }));
    });
    return { due: due, skipped: skipped };
  }

  function blockReason(customer, t, rule, settings, hour) {
    if (!customer) return 'no_customer';
    if (!t) return 'no_template';
    if (!normalizePhone(customer.phone)) return 'bad_phone';
    if (customer.optedOut) return 'opted_out';
    if ((t.kind || 'service') === 'promo') {
      if (!customer.marketingConsent) return 'no_consent';
      var qs = settings.quietStart != null ? settings.quietStart : 20, qe = settings.quietEnd != null ? settings.quietEnd : 9;
      if (hour != null && isQuietHour(hour, qs, qe)) return 'quiet_hours';
    }
    return null;
  }

  function buildMessage(o) {
    var c = o.contract || {}, cu = o.customer, t = o.template, tenant = o.tenant, offer = o.offer;
    var lang = cu.lang || t.lang || 'ar';
    var vars = {
      name: cu.name, business: (tenant.profile && (lang === 'en' ? tenant.profile.nameEn || tenant.profile.name : tenant.profile.name)) || tenant.name || '',
      item: c.item || '', number: c.number || '', expiry: c.endDate || '', days: o.daysLeft != null ? o.daysLeft : '',
      amount: c.amount != null && c.amount !== '' ? c.amount : '', offer: offer ? offer.title : '', offer_code: offer ? offer.code : '',
      renew_link: (tenant.settings && tenant.settings.renewLink) || ''
    };
    var body = renderTemplate(t.body, vars);
    if ((t.kind || 'service') === 'promo') body += optOutFooter(lang, o.channel);
    return {
      key: o.key, channel: o.channel, kind: t.kind || 'service', customerId: cu.id, customerName: cu.name,
      to: normalizePhone(cu.phone), body: body, templateId: t.id, waTemplateName: t.waTemplateName || '', lang: lang,
      vars: vars, waParams: (String(t.body || '').match(/\{\{\s*[a-zA-Z_]+\s*\}\}/g) || []).map(function (x) { var k = x.replace(/[{}\s]/g, ''); return vars[k] != null && vars[k] !== '' ? String(vars[k]) : '-'; }),
      contractId: c.id || null, source: o.source, sourceId: o.sourceId, status: 'queued'
    };
  }

  function indexBy(arr) { var o = {}; (arr || []).forEach(function (x) { o[x.id] = x; }); return o; }

  /* ---------------- promo codes ---------------- */
  /** returns null if usable, otherwise an error code */
  function promoError(p, ctx) {
    if (!p) return 'promo_not_found';
    if (p.active === false) return 'promo_inactive';
    var now = ctx.now || todayISO();
    if (p.startsAt && now < p.startsAt) return 'promo_not_started';
    if (p.expiresAt && now > p.expiresAt) return 'promo_expired';
    if (p.maxRedemptions && Number(p.redemptions || 0) >= Number(p.maxRedemptions)) return 'promo_used_up';
    if (p.plans && p.plans.length && p.plans.indexOf(ctx.planId) === -1) return 'promo_wrong_plan';
    if (p.cycles && p.cycles !== 'any' && p.cycles !== ctx.cycle) return 'promo_wrong_cycle';
    if (p.firstPaymentOnly && ctx.hasPaidBefore) return 'promo_first_only';
    if (p.perTenant && ctx.tenantRedemptions >= Number(p.perTenant)) return 'promo_already_used';
    return null;
  }

  /** Price breakdown for a plan purchase. Amounts in SAR, VAT exclusive prices. */
  function quote(plan, cycle, promo, ctx) {
    ctx = ctx || {};
    var base = cycle === 'yearly' ? Number(plan.priceYearly) : Number(plan.priceMonthly);
    var discount = 0, promoErr = null;
    if (promo) {
      promoErr = promoError(promo, { now: ctx.now, planId: plan.id, cycle: cycle, hasPaidBefore: ctx.hasPaidBefore, tenantRedemptions: ctx.tenantRedemptions || 0 });
      if (!promoErr) discount = promo.type === 'fixed' ? Math.min(base, Number(promo.value)) : base * Math.min(100, Number(promo.value)) / 100;
    }
    discount = round2(discount);
    var net = round2(base - discount);
    var rate = vatRateFor(ctx.country || 'SA', ctx.settings);
    var vat = round2(net * rate / 100);
    return { base: round2(base), discount: discount, net: net, vatRate: rate, vat: vat, total: round2(net + vat), promoError: promoErr, promoCode: promo && !promoErr ? promo.code : null, currency: 'SAR' };
  }

  /* ---------------- ZATCA ---------------- */
  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return Array.prototype.slice.call(new TextEncoder().encode(str));
    return Array.prototype.slice.call(Buffer.from(str, 'utf8'));
  }
  function toBase64(bytes) {
    if (typeof Buffer !== 'undefined' && typeof window === 'undefined') return Buffer.from(bytes).toString('base64');
    var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  /** ZATCA Phase-1 QR: TLV tags 1..5, Base64. timestamp = ISO 8601 */
  function zatcaTLV(sellerName, vatNumber, timestamp, totalWithVat, vatTotal) {
    var fields = [sellerName, vatNumber, timestamp, Number(totalWithVat).toFixed(2), Number(vatTotal).toFixed(2)];
    var out = [];
    fields.forEach(function (v, i) {
      var b = utf8Bytes(String(v));
      if (b.length > 255) throw new Error('TLV value too long');
      out.push(i + 1, b.length); out = out.concat(b);
    });
    return toBase64(out);
  }
  function decodeTLV(b64) {
    var bin = typeof atob !== 'undefined' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
    var bytes = []; for (var i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i));
    var res = {}, p = 0;
    while (p < bytes.length) {
      var tag = bytes[p], len = bytes[p + 1], val = bytes.slice(p + 2, p + 2 + len);
      res[tag] = typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(new Uint8Array(val)) : Buffer.from(val).toString('utf8');
      p += 2 + len;
    }
    return res;
  }
  function invoiceNumber(prefix, year, seq) { return (prefix || 'DYM') + '-' + year + '-' + String(seq).padStart(6, '0'); }
  /** B2B (buyer has VAT no.) => standard Tax Invoice; else Simplified */
  function invoiceKind(buyer) { return buyer && buyer.vatNumber ? 'standard' : 'simplified'; }

  /* ---------------- plans ---------------- */
  function planPeriodEnd(startISO, cycle) { return addMonthsISO(startISO, cycle === 'yearly' ? 12 : 1); }
  function monthKey(iso) { return String(iso || todayISO()).slice(0, 7); }

  var api = {
    TZ: TZ, round2: round2, vatRateFor: vatRateFor, todayISO: todayISO, hourIn: hourIn, daysBetween: daysBetween,
    addDaysISO: addDaysISO, addMonthsISO: addMonthsISO, isValidISODate: isValidISODate, normalizePhone: normalizePhone,
    isValidEmail: isValidEmail, isValidSaudiVAT: isValidSaudiVAT, renderTemplate: renderTemplate, TEMPLATE_VARS: TEMPLATE_VARS,
    isStopKeyword: isStopKeyword, optOutFooter: optOutFooter, isQuietHour: isQuietHour, computeDueReminders: computeDueReminders,
    computeCampaign: computeCampaign, promoError: promoError, quote: quote, zatcaTLV: zatcaTLV, decodeTLV: decodeTLV,
    invoiceNumber: invoiceNumber, invoiceKind: invoiceKind, planPeriodEnd: planPeriodEnd, monthKey: monthKey
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DayemEngine = api;
})(typeof window !== 'undefined' ? window : this);
