/* Dayem i18n — Arabic (default) / English */
(function () {
  'use strict';
  var D = {
    ar: {
      brand: 'دايم', tagline: 'عملاؤك.. دايماً معك',
      nav_dashboard: 'لوحة التحكم', nav_customers: 'العملاء', nav_contracts: 'الاشتراكات والوثائق', nav_rules: 'التذكيرات التلقائية', nav_templates: 'قوالب الرسائل',
      nav_offers: 'العروض للعملاء', nav_campaigns: 'الحملات', nav_messages: 'سجل الرسائل', nav_billing: 'الاشتراك والفواتير', nav_settings: 'الإعدادات',
      nav_overview: 'نظرة عامة', nav_tenants: 'المنشآت', nav_plans: 'الباقات', nav_promos: 'أكواد الخصم', nav_invoices: 'الفواتير', nav_payments: 'المدفوعات', nav_audit: 'سجل العمليات',
      logout: 'تسجيل الخروج', save: 'حفظ', cancel: 'إلغاء', add: 'إضافة', edit: 'تعديل', del: 'حذف', close: 'إغلاق', search: 'بحث...', actions: 'إجراءات', yes: 'نعم', no: 'لا', all: 'الكل', view: 'عرض', print: 'طباعة / PDF', confirm: 'تأكيد', back: 'رجوع',
      required: 'هذا الحقل مطلوب', invalid_phone: 'رقم جوال غير صحيح', invalid_email: 'بريد إلكتروني غير صحيح', invalid_date: 'تاريخ غير صحيح', invalid_vat: 'الرقم الضريبي السعودي 15 رقماً ويبدأ وينتهي بـ 3', invalid_number: 'رقم غير صحيح',
      saved: 'تم الحفظ', deleted: 'تم الحذف', confirm_delete: 'هل أنت متأكد من الحذف؟ لا يمكن التراجع.', no_data: 'لا توجد بيانات بعد',
      name: 'الاسم', phone: 'الجوال', email: 'البريد الإلكتروني', tags: 'التصنيفات', tags_hint: 'افصل بينها بفاصلة', language: 'لغة الرسائل', arabic: 'العربية', english: 'English', notes: 'ملاحظات', status: 'الحالة', date: 'التاريخ', amount: 'المبلغ', type: 'النوع', channel: 'القناة', created: 'تاريخ الإنشاء',
      consent: 'موافقة تسويقية', consent_label: 'العميل وافق على استلام العروض التسويقية', consent_source: 'مصدر الموافقة', consent_date: 'تاريخ الموافقة', opted_out: 'ألغى الاشتراك', opted_in: 'موافق', no_consent: 'بدون موافقة',
      import_csv: 'استيراد CSV', export_csv: 'تصدير CSV', imported: 'تم الاستيراد', customer: 'العميل', customers_count: 'عدد العملاء',
      item: 'المنتج / الخدمة', number: 'رقم الوثيقة / العقد', category: 'الفئة', start_date: 'تاريخ البداية', end_date: 'تاريخ الانتهاء', days_left: 'المتبقي', days: 'يوم', expired: 'منتهي', active: 'نشط', renewed: 'تم التجديد', cancelled: 'ملغي', mark_renewed: 'تم التجديد',
      cat_insurance: 'تأمين', cat_vehicle: 'مركبات', cat_health: 'صحة وعيادات', cat_fitness: 'نوادي رياضية', cat_education: 'تعليم', cat_realestate: 'عقارات وإيجار', cat_software: 'اشتراكات وبرمجيات', cat_maintenance: 'صيانة', cat_other: 'أخرى',
      rule_name: 'اسم القاعدة', days_before: 'قبل الانتهاء بـ (يوم)', template: 'القالب', offer: 'العرض المرفق', none: 'بدون', whatsapp: 'واتساب', sms: 'رسالة نصية', both: 'الاثنين', enabled: 'مفعّل',
      kind: 'نوع الرسالة', kind_service: 'خدمية (تذكير/تجديد)', kind_promo: 'تسويقية (عرض)', body: 'نص الرسالة', variables: 'المتغيرات (اضغط للإضافة)', preview: 'معاينة', wa_template: 'اسم قالب واتساب المعتمد من Meta', wa_template_hint: 'مطلوب لإرسال واتساب خارج نافذة 24 ساعة',
      code: 'الكود', title: 'العنوان', discount: 'الخصم', valid_until: 'صالح حتى',
      campaign: 'الحملة', audience: 'الجمهور', audience_tag: 'تصنيف العملاء', send_now: 'إرسال الآن', schedule: 'موعد الإرسال', draft: 'مسودة', scheduled: 'مجدولة', sent: 'تم الإرسال', queued: 'في الانتظار', failed: 'فشل', delivered: 'تم التسليم', skipped: 'تم التخطي',
      run_reminders: 'تشغيل التذكيرات الآن', run_result: 'تم إنشاء {n} رسالة، وتخطي {s}', reason: 'السبب',
      r_opted_out: 'ألغى الاشتراك', r_no_consent: 'لا توجد موافقة تسويقية', r_quiet_hours: 'خارج أوقات الإرسال المسموحة', r_quota: 'تجاوز رصيد الرسائل', r_bad_phone: 'رقم غير صالح', r_no_template: 'القالب غير موجود', r_no_customer: 'العميل غير موجود',
      k_customers: 'إجمالي العملاء', k_active: 'اشتراكات نشطة', k_expiring: 'تنتهي خلال 30 يوم', k_messages: 'رسائل هذا الشهر', k_renewal: 'نسبة التجديد', upcoming: 'تجديدات قادمة', usage: 'الاستخدام',
      plan: 'الباقة', current_plan: 'باقتك الحالية', trial: 'تجربة مجانية', trial_ends: 'تنتهي التجربة', renews_on: 'التجديد في', change_plan: 'ترقية / تغيير الباقة', monthly: 'شهري', yearly: 'سنوي', per_month: '/ شهرياً', per_year: '/ سنوياً', save_2m: 'وفّر شهرين',
      promo_code: 'كود الخصم', apply: 'تطبيق', subtotal: 'المجموع قبل الضريبة', vat: 'ضريبة القيمة المضافة', total: 'الإجمالي', pay: 'ادفع الآن', pay_method: 'طريقة الدفع', bank_transfer: 'تحويل بنكي', card: 'مدى / فيزا / ماستركارد', applepay: 'Apple Pay', stcpay: 'STC Pay',
      demo_pay_note: 'وضع العرض التجريبي: لن يتم خصم أي مبلغ حقيقي.', bank_note: 'سيتم إنشاء طلب دفع، وتفعيل الباقة بعد تأكيد الإدارة لاستلام التحويل.', payment_ok: 'تم الدفع بنجاح وإصدار الفاتورة الضريبية', payment_pending: 'تم إنشاء طلب التحويل البنكي',
      invoices: 'الفواتير', invoice: 'فاتورة', invoice_no: 'رقم الفاتورة', tax_invoice: 'فاتورة ضريبية', simplified_invoice: 'فاتورة ضريبية مبسطة', credit_note: 'إشعار دائن', paid: 'مدفوعة', pending: 'بانتظار الدفع', unpaid: 'غير مدفوعة',
      company_profile: 'بيانات المنشأة', legal_name: 'الاسم القانوني (عربي)', legal_name_en: 'الاسم القانوني (إنجليزي)', vat_number: 'الرقم الضريبي', cr_number: 'السجل التجاري', address: 'العنوان الوطني', city: 'المدينة', country: 'الدولة',
      sending: 'إعدادات الإرسال', wa_number: 'رقم واتساب للأعمال', sms_sender: 'اسم المرسل (SMS)', sms_sender_hint: 'للرسائل التسويقية يجب أن ينتهي بـ -AD حسب هيئة الاتصالات', quiet: 'أوقات منع الرسائل التسويقية', quiet_from: 'من الساعة', quiet_to: 'إلى الساعة', renew_link: 'رابط التجديد / الدفع لعملائك', timezone: 'المنطقة الزمنية',
      compliance: 'الامتثال وحماية البيانات', export_all: 'تصدير كل بياناتي', delete_account: 'طلب حذف الحساب',
      // admin
      mrr: 'الإيراد الشهري المتكرر', revenue: 'إجمالي الإيرادات', tenants: 'المنشآت', paying: 'مشتركون', pending_transfers: 'تحويلات بانتظار التأكيد', suspend: 'إيقاف', activate: 'تفعيل', suspended: 'موقوف', extend: 'تمديد',
      plan_name: 'اسم الباقة (عربي)', plan_name_en: 'اسم الباقة (إنجليزي)', price_monthly: 'السعر الشهري (ريال، قبل الضريبة)', price_yearly: 'السعر السنوي (ريال، قبل الضريبة)', customer_limit: 'حد العملاء', message_quota: 'رسائل شهرياً', features: 'المميزات (سطر لكل ميزة)', popular: 'الأكثر طلباً',
      promo_type: 'نوع الخصم', percent: 'نسبة %', fixed: 'مبلغ ثابت', value: 'القيمة', starts: 'يبدأ', expires: 'ينتهي', max_uses: 'الحد الأقصى للاستخدام', per_tenant: 'مرات لكل منشأة', uses: 'الاستخدامات', applies_plans: 'الباقات المشمولة (فارغ = الكل)', cycles: 'دورة الفوترة', any: 'أي', first_only: 'لأول دفعة فقط',
      mark_paid: 'تأكيد الاستلام', issue_credit: 'إصدار إشعار دائن', seller_info: 'بيانات البائع (تظهر في الفواتير)', vat_rates: 'نسب الضريبة', invoice_prefix: 'بادئة رقم الفاتورة', bank_details: 'بيانات الحساب البنكي (IBAN)', payment_methods: 'طرق الدفع المفعلة',
      actor: 'المستخدم', action: 'العملية', details: 'التفاصيل',
      promo_not_found: 'الكود غير موجود', promo_inactive: 'الكود غير مفعل', promo_not_started: 'الكود لم يبدأ بعد', promo_expired: 'انتهت صلاحية الكود', promo_used_up: 'تم استنفاد الكود', promo_wrong_plan: 'الكود لا ينطبق على هذه الباقة', promo_wrong_cycle: 'الكود لا ينطبق على دورة الفوترة هذه', promo_first_only: 'الكود لأول دفعة فقط', promo_already_used: 'استخدمت هذا الكود من قبل', promo_applied: 'تم تطبيق الخصم',
      login: 'تسجيل الدخول', signup: 'إنشاء حساب', password: 'كلمة المرور', business_name: 'اسم المنشأة', demo_enter: 'دخول تجريبي للمنشأة', demo_admin: 'دخول تجريبي للإدارة', demo_mode: 'وضع العرض التجريبي — البيانات محفوظة في متصفحك فقط', reset_demo: 'إعادة ضبط البيانات التجريبية', no_account: 'ليس لديك حساب؟', have_account: 'لديك حساب؟', agree_terms: 'أوافق على الشروط والأحكام وسياسة الخصوصية', forgot: 'نسيت كلمة المرور؟',
      sso_google: 'المتابعة باستخدام Google', sso_apple: 'المتابعة باستخدام Apple', or_email: 'أو بالبريد الإلكتروني', complete_profile: 'أكمل بيانات منشأتك',
      not_admin: 'هذا الحساب ليس لديه صلاحيات الإدارة', welcome: 'أهلاً', loading: 'جاري التحميل...', error_generic: 'حدث خطأ، حاول مرة أخرى', offline: 'لا يوجد اتصال بالإنترنت'
    },
    en: {
      brand: 'Dayem', tagline: 'Keep your customers. Always.',
      nav_dashboard: 'Dashboard', nav_customers: 'Customers', nav_contracts: 'Subscriptions & Policies', nav_rules: 'Auto reminders', nav_templates: 'Message templates',
      nav_offers: 'Customer offers', nav_campaigns: 'Campaigns', nav_messages: 'Message log', nav_billing: 'Plan & invoices', nav_settings: 'Settings',
      nav_overview: 'Overview', nav_tenants: 'Businesses', nav_plans: 'Plans', nav_promos: 'Promo codes', nav_invoices: 'Invoices', nav_payments: 'Payments', nav_audit: 'Audit log',
      logout: 'Log out', save: 'Save', cancel: 'Cancel', add: 'Add', edit: 'Edit', del: 'Delete', close: 'Close', search: 'Search...', actions: 'Actions', yes: 'Yes', no: 'No', all: 'All', view: 'View', print: 'Print / PDF', confirm: 'Confirm', back: 'Back',
      required: 'This field is required', invalid_phone: 'Invalid mobile number', invalid_email: 'Invalid email', invalid_date: 'Invalid date', invalid_vat: 'Saudi VAT number is 15 digits starting and ending with 3', invalid_number: 'Invalid number',
      saved: 'Saved', deleted: 'Deleted', confirm_delete: 'Delete this permanently? This cannot be undone.', no_data: 'Nothing here yet',
      name: 'Name', phone: 'Mobile', email: 'Email', tags: 'Tags', tags_hint: 'Comma separated', language: 'Message language', arabic: 'العربية', english: 'English', notes: 'Notes', status: 'Status', date: 'Date', amount: 'Amount', type: 'Type', channel: 'Channel', created: 'Created',
      consent: 'Marketing consent', consent_label: 'Customer agreed to receive marketing offers', consent_source: 'Consent source', consent_date: 'Consent date', opted_out: 'Opted out', opted_in: 'Opted in', no_consent: 'No consent',
      import_csv: 'Import CSV', export_csv: 'Export CSV', imported: 'Imported', customer: 'Customer', customers_count: 'Customers',
      item: 'Product / service', number: 'Policy / contract no.', category: 'Category', start_date: 'Start date', end_date: 'Expiry date', days_left: 'Left', days: 'days', expired: 'Expired', active: 'Active', renewed: 'Renewed', cancelled: 'Cancelled', mark_renewed: 'Mark renewed',
      cat_insurance: 'Insurance', cat_vehicle: 'Vehicles', cat_health: 'Health & clinics', cat_fitness: 'Gyms', cat_education: 'Education', cat_realestate: 'Real estate & rent', cat_software: 'Subscriptions & software', cat_maintenance: 'Maintenance', cat_other: 'Other',
      rule_name: 'Rule name', days_before: 'Days before expiry', template: 'Template', offer: 'Attached offer', none: 'None', whatsapp: 'WhatsApp', sms: 'SMS', both: 'Both', enabled: 'Enabled',
      kind: 'Message type', kind_service: 'Service (reminder/renewal)', kind_promo: 'Marketing (offer)', body: 'Message text', variables: 'Variables (tap to insert)', preview: 'Preview', wa_template: 'Meta-approved WhatsApp template name', wa_template_hint: 'Required to message outside the 24-hour window',
      code: 'Code', title: 'Title', discount: 'Discount', valid_until: 'Valid until',
      campaign: 'Campaign', audience: 'Audience', audience_tag: 'Customer tag', send_now: 'Send now', schedule: 'Send at', draft: 'Draft', scheduled: 'Scheduled', sent: 'Sent', queued: 'Queued', failed: 'Failed', delivered: 'Delivered', skipped: 'Skipped',
      run_reminders: 'Run reminders now', run_result: '{n} messages created, {s} skipped', reason: 'Reason',
      r_opted_out: 'Customer opted out', r_no_consent: 'No marketing consent', r_quiet_hours: 'Outside allowed sending hours', r_quota: 'Message quota reached', r_bad_phone: 'Invalid number', r_no_template: 'Template missing', r_no_customer: 'Customer missing',
      k_customers: 'Total customers', k_active: 'Active subscriptions', k_expiring: 'Expiring in 30 days', k_messages: 'Messages this month', k_renewal: 'Renewal rate', upcoming: 'Upcoming renewals', usage: 'Usage',
      plan: 'Plan', current_plan: 'Your plan', trial: 'Free trial', trial_ends: 'Trial ends', renews_on: 'Renews on', change_plan: 'Upgrade / change plan', monthly: 'Monthly', yearly: 'Yearly', per_month: '/ month', per_year: '/ year', save_2m: '2 months free',
      promo_code: 'Promo code', apply: 'Apply', subtotal: 'Subtotal (excl. VAT)', vat: 'VAT', total: 'Total', pay: 'Pay now', pay_method: 'Payment method', bank_transfer: 'Bank transfer', card: 'mada / Visa / Mastercard', applepay: 'Apple Pay', stcpay: 'STC Pay',
      demo_pay_note: 'Demo mode: no real money will be charged.', bank_note: 'A payment request will be created; your plan activates once we confirm the transfer.', payment_ok: 'Payment successful — tax invoice issued', payment_pending: 'Bank transfer request created',
      invoices: 'Invoices', invoice: 'Invoice', invoice_no: 'Invoice no.', tax_invoice: 'Tax Invoice', simplified_invoice: 'Simplified Tax Invoice', credit_note: 'Credit Note', paid: 'Paid', pending: 'Pending payment', unpaid: 'Unpaid',
      company_profile: 'Business profile', legal_name: 'Legal name (Arabic)', legal_name_en: 'Legal name (English)', vat_number: 'VAT number', cr_number: 'Commercial registration', address: 'National address', city: 'City', country: 'Country',
      sending: 'Sending settings', wa_number: 'WhatsApp Business number', sms_sender: 'SMS sender name', sms_sender_hint: 'Promotional SMS sender must end with -AD (CST rule)', quiet: 'No-marketing hours', quiet_from: 'From hour', quiet_to: 'To hour', renew_link: 'Renewal / payment link for your customers', timezone: 'Time zone',
      compliance: 'Compliance & data protection', export_all: 'Export all my data', delete_account: 'Request account deletion',
      mrr: 'Monthly recurring revenue', revenue: 'Total revenue', tenants: 'Businesses', paying: 'Paying', pending_transfers: 'Transfers awaiting confirmation', suspend: 'Suspend', activate: 'Activate', suspended: 'Suspended', extend: 'Extend',
      plan_name: 'Plan name (Arabic)', plan_name_en: 'Plan name (English)', price_monthly: 'Monthly price (SAR, excl. VAT)', price_yearly: 'Yearly price (SAR, excl. VAT)', customer_limit: 'Customer limit', message_quota: 'Messages / month', features: 'Features (one per line)', popular: 'Most popular',
      promo_type: 'Discount type', percent: 'Percent %', fixed: 'Fixed amount', value: 'Value', starts: 'Starts', expires: 'Expires', max_uses: 'Max redemptions', per_tenant: 'Uses per business', uses: 'Uses', applies_plans: 'Plans (empty = all)', cycles: 'Billing cycle', any: 'Any', first_only: 'First payment only',
      mark_paid: 'Confirm received', issue_credit: 'Issue credit note', seller_info: 'Seller details (shown on invoices)', vat_rates: 'VAT rates', invoice_prefix: 'Invoice number prefix', bank_details: 'Bank account (IBAN)', payment_methods: 'Enabled payment methods',
      actor: 'User', action: 'Action', details: 'Details',
      promo_not_found: 'Code not found', promo_inactive: 'Code is inactive', promo_not_started: 'Code not active yet', promo_expired: 'Code expired', promo_used_up: 'Code fully redeemed', promo_wrong_plan: 'Code not valid for this plan', promo_wrong_cycle: 'Code not valid for this billing cycle', promo_first_only: 'Code valid on first payment only', promo_already_used: 'You already used this code', promo_applied: 'Discount applied',
      login: 'Log in', signup: 'Create account', password: 'Password', business_name: 'Business name', demo_enter: 'Try business demo', demo_admin: 'Try admin demo', demo_mode: 'Demo mode — data is stored in your browser only', reset_demo: 'Reset demo data', no_account: 'No account?', have_account: 'Have an account?', agree_terms: 'I agree to the Terms and Privacy Policy', forgot: 'Forgot password?',
      sso_google: 'Continue with Google', sso_apple: 'Continue with Apple', or_email: 'or with email', complete_profile: 'Complete your business details',
      not_admin: 'This account has no admin access', welcome: 'Welcome', loading: 'Loading...', error_generic: 'Something went wrong, please try again', offline: 'You are offline'
    }
  };
  var lang = 'ar';
  try { lang = localStorage.getItem('dayem_lang') === 'en' ? 'en' : 'ar'; } catch (e) { lang = 'ar'; }
  function t(k, vars) {
    var s = (D[lang] && D[lang][k]) || (D.ar[k]) || k;
    if (vars) Object.keys(vars).forEach(function (v) { s = s.replace('{' + v + '}', vars[v]); });
    return s;
  }
  function apply(root) {
    var html = document.documentElement;
    html.lang = lang; html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    (root || document).querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    (root || document).querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    (root || document).querySelectorAll('[data-ar]').forEach(function (el) { el.innerHTML = lang === 'ar' ? el.getAttribute('data-ar') : el.getAttribute('data-en'); });
  }
  function set(l) { lang = l === 'en' ? 'en' : 'ar'; try { localStorage.setItem('dayem_lang', lang); } catch (e) {} apply(); document.dispatchEvent(new CustomEvent('langchange')); }
  window.I18N = { t: t, apply: apply, set: set, toggle: function () { set(lang === 'ar' ? 'en' : 'ar'); }, get lang() { return lang; }, dict: D };
  window.t = t;
  if (document.readyState !== 'loading') apply(); else document.addEventListener('DOMContentLoaded', function () { apply(); });
})();
