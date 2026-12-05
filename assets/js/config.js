/*
 * Dayem configuration.
 * mode: 'demo'     → runs fully in the browser with sample data (good for GitHub Pages preview)
 * mode: 'firebase' → real accounts, database, scheduled WhatsApp/SMS and payments (see README)
 * Firebase web config is NOT secret; real secrets (Moyasar secret key, WhatsApp/SMS tokens)
 * live only in Cloud Functions secrets — never put them here.
 */
window.DAYEM_CONFIG = {
  mode: 'demo',
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  },
  functionsRegion: 'me-central2',
  // Moyasar publishable key (pk_live_... or pk_test_...) — safe to expose
  moyasarPublishableKey: '',
  supportEmail: 'support@dayem.app',
  supportWhatsApp: ''
};
