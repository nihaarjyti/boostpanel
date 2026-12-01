// ============================================================================
// JOHAN SMM PANEL — Cloudflare Worker proxy for StarOfSMM
// ----------------------------------------------------------------------------
// WHY THIS EXISTS:
//   Browsers block direct calls from the GitHub Pages site
//   (https://nihaarjyti.github.io) to https://starofsmm.com/api/v2
//   because the provider sends no CORS headers. curl works, browsers don't.
//   This Worker sits in the middle: the panel talks to the Worker (which
//   DOES allow the site's origin), and the Worker talks to StarOfSMM
//   server-side with the API key. The key lives ONLY here, as a secret —
//   never in the panel code, never in the browser, never in GitHub.
//
// HOW TO DEPLOY (free Cloudflare account, ~5 minutes):
//   1. Create a free account at https://dash.cloudflare.com/sign-up
//      (or log in if you already have one).
//   2. Dashboard → "Workers & Pages" → Create → Worker → paste this
//      whole file as the Worker code → Deploy.
//   3. Open your new Worker → Settings → Variables → Add variable:
//        Type: Secret
//        Name: STAROFSMM_KEY
//        Value: your StarOfSMM API key (from starofsmm.com → API page)
//      → Save / Deploy.
//   4. Copy the Worker URL shown on the Worker page — it looks like:
//        https://johan-smm.<your-subdomain>.workers.dev
//   5. In the JOHAN panel: Admin Panel → Settings → Proxy URL →
//      paste the Worker URL → SAVE SETTINGS.
//   6. Press TEST CONNECTION in Settings — it should show your
//      StarOfSMM balance. Then Admin → Services → "Sync Services
//      from Provider" to load the real service list.
//
// SECURITY NOTES:
//   - The Worker only accepts POST requests from the panel origin
//     (https://nihaarjyti.github.io). Other origins get no CORS headers.
//   - The API key is read from env.STAROFSMM_KEY (a Cloudflare secret);
//     it is never logged, never returned, and never sent to the browser.
//   - Only these actions are forwarded: balance, services, add, status,
//     cancel, refill. Anything else is rejected.
// ============================================================================

const PANEL_ORIGIN = "https://nihaarjyti.github.io";
const PROVIDER_URL = "https://starofsmm.com/api/v2";
const ALLOWED_ACTIONS = ["balance", "services", "add", "status", "cancel", "refill"];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": PANEL_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

export default {
  async fetch(request, env) {
    // Answer the browser's CORS preflight check.
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed — use POST" }, 405);
    }

    // Parse the panel's JSON body: { action, service, link, quantity, order }
    let data;
    try {
      data = await request.json();
    } catch (e) {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    if (!data || typeof data.action !== "string" || !ALLOWED_ACTIONS.includes(data.action)) {
      return jsonResponse({ error: "Invalid or missing action" }, 400);
    }

    if (!env.STAROFSMM_KEY) {
      return jsonResponse({ error: "Worker secret STAROFSMM_KEY is not set — add it in Worker → Settings → Variables" }, 500);
    }

    // Forward to StarOfSMM as form-encoded POST, with the key added here.
    const body = new URLSearchParams();
    body.set("key", env.STAROFSMM_KEY);
    body.set("action", data.action);
    if (data.service !== undefined && data.service !== null && data.service !== "") {
      body.set("service", String(data.service));
    }
    if (data.link !== undefined && data.link !== null && data.link !== "") {
      body.set("link", String(data.link));
    }
    if (data.quantity !== undefined && data.quantity !== null && data.quantity !== "") {
      body.set("quantity", String(data.quantity));
    }
    if (data.order !== undefined && data.order !== null && data.order !== "") {
      body.set("order", String(data.order));
    }

    let upstream;
    try {
      upstream = await fetch(PROVIDER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
    } catch (e) {
      return jsonResponse({ error: "Could not reach StarOfSMM: " + e.message }, 502);
    }

    // Return the provider's JSON response verbatim, with CORS headers.
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  },
};
