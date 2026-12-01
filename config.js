// BoostPanel — panel configuration (PLACEHOLDERS ONLY — NO SECRETS HERE)
//
// HOW THE API WORKS:
//   The SMM provider API URL and key are NOT stored in this file.
//   The admin enters them in the Admin Panel → Settings tab, and they are
//   saved ONLY in that browser's localStorage (key: "bp_settings").
//   They never go into the code or the GitHub repo.
//
//   Effective settings resolution (highest priority first):
//     1. localStorage "bp_settings"  (set from the admin panel)
//     2. The defaults below (config.js)
//
//   Standard provider API pattern used by most SMM providers:
//     POST <apiUrl> with Content-Type: application/x-www-form-urlencoded
//     action=add & key=<KEY> & service=<SERVICE_ID> & link=<LINK> & quantity=<QTY>
//     action=status & key=<KEY> & order=<ORDER_ID>
//     action=balance & key=<KEY>
//
//   If no API URL/key is configured, the panel works in LOCAL mode:
//   orders are saved in the browser and the admin processes them manually
//   from the Admin Panel → Orders tab.

const PANEL_CONFIG = {
  apiUrl: "https://starofsmm.com/api/v2",  // StarOfSMM API — key is set in Admin → Settings, never here
  apiKey: "",        // NEVER put a real key here — set it in Admin → Settings
  currency: "₹",    // prices are shown in INR (confirmed by owner, 1 Dec 2026)
  brand: "BoostPanel"
};
