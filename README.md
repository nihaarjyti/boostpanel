# BoostPanel — Free SMM Panel (GitHub Pages)

A cool, dark, neon-gradient SMM panel with a storefront and an admin panel.
Pure HTML/CSS/JS — no build step, no server needed. Free hosting on GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Customer storefront: services, order form, track order, FAQ |
| `admin.html` | Admin panel (login first): services, orders, settings |
| `style.css` | All styling for both pages |
| `app.js` | Storefront logic (services, orders, provider API calls) |
| `admin.js` | Admin panel logic |
| `config.js` | Placeholders only — **no secrets, no API key** |

## 1. Put it on GitHub (free)

1. Create a **public** repository on GitHub, e.g. `boostpanel` (or any name).
2. Upload all files from this folder to the repo (root of the repo, not inside a subfolder).
3. Go to **Settings → Pages** → under "Build and deployment", Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.
4. Wait 1–2 minutes. Your panel is live at:
   `https://<your-github-username>.github.io/<repo-name>/`
5. Admin panel: same URL + `admin.html`

## 2. First login (admin panel)

- Open `admin.html` and log in with:
  - **ID:** `admin`
  - **Password:** `admin123`
- **Change the password immediately:** Settings tab → Change Admin Password.
  The default is temporary and only a basic lock — a static site has no real
  server-side security, so do not rely on it alone for anything sensitive.

## 3. Connect your SMM provider (API URL + key)

1. In the admin panel, go to the **Settings** tab.
2. Paste your provider's **API URL** (e.g. `https://provider.example.com/api/v2`)
   and your **API Key**.
3. Save. That is all — orders placed on the storefront will now also be sent
   to your provider automatically (action=add), and Track Order will check the
   live provider status (action=status).

Notes:
- The panel uses the standard provider API pattern:
  `POST <apiUrl>` with `application/x-www-form-urlencoded` body —
  `key`, `action=add`, `service`, `link`, `quantity`.
- If the provider's server blocks browser requests (CORS), the order is still
  saved locally and you can send it manually from the Orders tab
  ("Send to Provider") or process it on the provider's own dashboard.
- If no API is configured, the panel works in **local mode**: orders are saved
  in the browser and you fulfil them manually.

## 4. Customise it (no coding needed)

All from the Admin Panel — **Settings** tab:
- **Brand name & tagline** — shown in the nav, hero and footer.
- **Accent theme** — 5 neon gradients (violet-cyan, pink-orange, green-teal,
  blue-indigo, red-gold).
- **Announcement banner** — a message bar at the top of the storefront.
- **Profit margin %** — "Apply Margin to All Services" recalculates every
  selling price from its provider rate: `price = rate × (1 + margin/100)`.

**Services** tab: add, edit, delete or hide services (platform, name,
description, provider rate, selling price per 1000, min/max quantity,
provider service ID used for API orders).

**Orders** tab: see every customer order, change its status
(Pending → Processing → Completed / Cancelled), and send it to the provider.

**Backup & Restore** (Settings tab): export everything as JSON, or import a
backup file. Keep backup files private — they can contain your API key.

## 5. Security — read this

- **Never commit an API key to GitHub.** The key lives ONLY in the admin's
  browser (localStorage) after you enter it in Settings. `config.js` contains
  empty placeholders on purpose.
- The admin login is a **basic client-side lock**. Anyone who can read the
  repo can see how it works. For real protection, host the admin page
  separately or put it behind a proper server login later.
- Do not use a personal password as the admin password, and clear the API key
  from Settings if you log in from a shared computer.

## Demo data

The panel ships with 16 demo services (Instagram, YouTube, TikTok, Facebook,
Telegram, Spotify) with prices in ₹. Edit or delete them from the Admin Panel
→ Services tab. Demo orders are stored in the visitor's own browser
(localStorage) — they are not shared between devices.
