# JOHAN SMM PANEL — Free SMM Panel (GitHub Pages)

The owner's own design (single-file, sidebar + hero + stats + order form), wired to the
real StarOfSMM provider API. Pure HTML/CSS/JS — no build step, no server needed.
Free hosting on GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole panel: customer dashboard + Admin Panel, self-contained |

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

## Sync services

Admin → Services → **Sync Services from Provider**.
This calls `action=services` and imports the provider list (service ID, name, rate,
min/max, category). Selling prices default to provider rate × 1.5 — change them in
the Services table. You can also add/edit/delete services manually there.

## How orders work

- Customer places an order → if the API key is set, the panel calls `action=add`
  and shows the provider order ID; balance is fetched live (`action=balance`).
- If the key is not set, or the API call fails (e.g. browser CORS block), the order
  is saved locally with status "Pending — admin will process" and the admin can
  send it later from Admin → Orders → **Send to Provider**.

## What is still demo (intentionally)

- **Add Funds** — no payment gateway is connected.
- **Support / Tickets** — no backend; messages are not sent anywhere.
- **Top Services / stats** — the "250+" services fallback shows until services are synced.

## Security notes

- Never commit an API key or the admin password to the repo. The repo is public.
- The admin login is a basic browser-side lock, not real server security.
- Orders and services live in the browser's localStorage; use Admin → Settings →
  Export Backup to keep a JSON copy.
