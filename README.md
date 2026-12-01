# JOHAN SMM PANEL — Free SMM Panel (GitHub Pages)

The owner's own design (single-file, sidebar + hero + stats + order form), wired to the
real StarOfSMM provider API. Pure HTML/CSS/JS — no build step, no server needed.
Free hosting on GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole panel: customer dashboard + Admin Panel, self-contained |
| `cloudflare-worker.js` | Free Cloudflare Worker proxy — see "Why sync fails" below; deploy it and paste its URL in Admin → Settings → Proxy URL |

## Provider

- **StarOfSMM** — API URL: `https://starofsmm.com/api/v2` (public endpoint, in the code)
- Currency: ₹ (INR)
- Standard API pattern: `POST` as `application/x-www-form-urlencoded` with
  `key` + `action=services` / `action=add` / `action=status` / `action=balance`

## Deploy (GitHub Pages)

1. Push `index.html` to the repo root (e.g. `nihaarjyti/boostpanel`, branch `main`).
2. Repo → Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save.
3. Live at `https://<username>.github.io/boostpanel/`

## Admin login (temporary — change it!)

- Open the site → sidebar **Admin Panel** → ID `admin`, password `admin123`
- After first login: Admin → Settings → Change Admin Password.
- The login is only a basic lock stored in the browser — never use a personal password.

## API key — how to enter it (never in chat, never in code)

1. Log in to the Admin Panel.
2. Go to **Settings** → paste your StarOfSMM API key in the **API Key** field → Save.
3. The key is stored **only in that browser's localStorage** (`johan_settings`).
   It never goes into `index.html`, the git repo, or any chat.
4. **Recommended instead: use the Worker proxy below.** Then leave the API Key
   field empty — the key lives in the Worker (Cloudflare secret), not in the
   browser at all.

## Why sync fails in the browser (CORS) and the free fix

**The problem, in plain words:** the panel lives on GitHub Pages
(`https://nihaarjyti.github.io`) but the StarOfSMM API lives on
`starofsmm.com`. Browsers block a website from calling another website's API
unless that API explicitly allows it — StarOfSMM sends no such permission
(CORS headers), so every direct call from the panel (sync, balance, orders)
fails in the browser. A `curl` test works because curl is not a browser and
does not enforce this rule. This is not a wrong key or a wrong URL — the key
was entered correctly; the browser simply refuses to send the request.

**The free fix — Cloudflare Worker proxy (`cloudflare-worker.js`):**
a tiny free server-side middleman. The panel talks to your Worker (which
allows the site), and the Worker talks to StarOfSMM with the key.

1. Create a free account at https://dash.cloudflare.com/sign-up (or log in).
2. Dashboard → **Workers & Pages** → Create → Worker → paste the whole
   `cloudflare-worker.js` file as the code → **Deploy**.
3. Open the Worker → **Settings → Variables** → Add variable → Type **Secret**,
   Name `STAROFSMM_KEY`, Value = your StarOfSMM API key → Save.
4. Copy the Worker URL, e.g. `https://johan-smm.<your-subdomain>.workers.dev`.
5. In the panel: Admin Panel → **Settings** → **Proxy URL** → paste the
   Worker URL → **SAVE SETTINGS**.
6. Press **TEST CONNECTION** — it should show your StarOfSMM balance.
7. Admin → Services → **Sync Services from Provider** — the real list loads.
   Orders and balance now work through the Worker; the API Key field can stay
   empty in the browser.

**Manual workaround (no proxy):** add services by hand in Admin → Services —
copy each one from the provider's Services page (name, provider service ID,
rate, selling price). Customer orders then save locally as "Pending" and the
admin sends them from Admin → Orders → **Send to Provider** — but that also
needs the proxy (or a browser without the CORS block), so the Worker is the
real fix.

## Sync services

Admin → Services → **Sync Services from Provider**.
This calls `action=services` and imports the provider list (service ID, name, rate,
min/max, category). Selling prices default to provider rate × 1.5 — change them in
the Services table. You can also add/edit/delete services manually there.

## How orders work

- **Proxy mode (recommended):** Proxy URL set in Settings → the panel sends the
  order to your Cloudflare Worker, the Worker calls `action=add` with the key
  and returns the provider order ID; balance is fetched live (`action=balance`).
- **Direct mode:** API key set in Settings (no proxy) → the panel calls the
  provider directly. This usually fails in browsers because of the CORS block
  above — use the Worker instead.
- If neither is set, or the API call fails, the order is saved locally with
  status "Pending — admin will process" and the admin can send it later from
  Admin → Orders → **Send to Provider**.

## What is still demo (intentionally)

- **Add Funds** — no payment gateway is connected.
- **Support / Tickets** — no backend; messages are not sent anywhere.
- **Top Services / stats** — the "250+" services fallback shows until services are synced.

## Security notes

- Never commit an API key or the admin password to the repo. The repo is public.
- The admin login is a basic browser-side lock, not real server security.
- Orders and services live in the browser's localStorage; use Admin → Settings →
  Export Backup to keep a JSON copy.
