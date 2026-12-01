/* ============================================================
   BoostPanel — admin panel logic (admin.html)
   SECURITY NOTE: this is a BASIC lock for a static site.
   - Default login: admin / admin123  (TEMPORARY — change it in
     Settings → Change Admin Password right after first login.)
   - Credentials are checked in this file only as a DEFAULT.
     A changed password is stored in this browser's localStorage.
   - The provider API key is stored ONLY in localStorage
     ("bp_settings") and is NEVER written into any repo file.
   - For real protection, put the admin panel behind a server
     login or restrict the /admin.html page. Do not rely on this
     lock alone for anything sensitive.
   ============================================================ */

(function () {
  "use strict";

  var DEFAULT_ADMIN_ID = "admin";
  var DEFAULT_ADMIN_PASS = "admin123";

  /* ---------- Storage helpers ---------- */
  function lsGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* blocked */ }
  }

  var DEMO_SERVICES_FALLBACK = null; // services come from bp_services or the demo list in app.js

  function getSettings() {
    var stored = lsGet("bp_settings", {});
    var cfg = (typeof PANEL_CONFIG !== "undefined") ? PANEL_CONFIG : {};
    return {
      apiUrl: stored.apiUrl !== undefined ? stored.apiUrl : (cfg.apiUrl || ""),
      apiKey: stored.apiKey !== undefined ? stored.apiKey : (cfg.apiKey || ""),
      currency: stored.currency || cfg.currency || "₹",
      brand: stored.brand || cfg.brand || "BoostPanel",
      tagline: stored.tagline || "Grow every platform. One panel, every service.",
      accent: stored.accent || "violet-cyan",
      announcement: stored.announcement || "",
      margin: (stored.margin === undefined || stored.margin === null) ? 100 : stored.margin
    };
  }
  function saveSettings(s) { lsSet("bp_settings", s); }

  function getServices() {
    var saved = lsGet("bp_services", null);
    if (saved && saved.length) return saved;
    return []; // admin seeds from demo list on first open
  }
  function saveServices(list) { lsSet("bp_services", list); }

  function getOrders() { return lsGet("bp_orders", []); }
  function saveOrders(list) { lsSet("bp_orders", list); }

  function money(n) {
    return getSettings().currency + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtQty(n) { return Number(n).toLocaleString("en-IN"); }

  var ACCENTS = {
    "violet-cyan": ["#8b5cf6", "#22d3ee", "linear-gradient(135deg,#8b5cf6,#22d3ee)"],
    "pink-orange": ["#ec4899", "#f97316", "linear-gradient(135deg,#ec4899,#f97316)"],
    "green-teal": ["#10b981", "#14b8a6", "linear-gradient(135deg,#10b981,#14b8a6)"],
    "blue-indigo": ["#3b82f6", "#6366f1", "linear-gradient(135deg,#3b82f6,#6366f1)"],
    "red-gold": ["#ef4444", "#f59e0b", "linear-gradient(135deg,#ef4444,#f59e0b)"]
  };

  function applyAccent() {
    var a = ACCENTS[getSettings().accent] || ACCENTS["violet-cyan"];
    document.documentElement.style.setProperty("--accent-1", a[0]);
    document.documentElement.style.setProperty("--accent-2", a[1]);
  }

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  /* ---------- Auth ---------- */
  function adminCreds() {
    var saved = lsGet("bp_admin_creds", null);
    if (saved && saved.id && saved.pass) return saved;
    return { id: DEFAULT_ADMIN_ID, pass: DEFAULT_ADMIN_PASS };
  }
  function isLoggedIn() { return sessionStorage.getItem("bp_admin_auth") === "1"; }

  function showDashboard() {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("admin-screen").classList.remove("hidden");
    var brandEl = document.getElementById("admin-brand");
    if (brandEl) brandEl.textContent = getSettings().brand;
    renderAll();
  }
  function showLogin() {
    document.getElementById("login-screen").classList.remove("hidden");
    document.getElementById("admin-screen").classList.add("hidden");
  }

  /* ---------- Dashboard stats ---------- */
  function renderStats() {
    var services = getServices();
    var orders = getOrders();
    var pending = orders.filter(function (o) { return o.status === "Pending" || o.status === "Processing"; }).length;
    var completed = orders.filter(function (o) { return o.status === "Completed"; }).length;
    var revenue = orders.filter(function (o) { return o.status === "Completed"; })
      .reduce(function (sum, o) { return sum + (Number(o.total) || 0); }, 0);
    setText("stat-services", services.length);
    setText("stat-pending", pending);
    setText("stat-completed", completed);
    setText("stat-revenue", money(revenue));
  }
  function setText(id, val) { var el = document.getElementById(id); if (el) el.textContent = val; }

  /* ---------- Services tab ---------- */
  var editingServiceId = null;

  function renderServices() {
    var tbody = document.getElementById("services-body");
    var empty = document.getElementById("services-empty");
    if (!tbody) return;
    var list = getServices();
    if (!list.length) {
      tbody.innerHTML = "";
      if (empty) empty.classList.remove("hidden");
      return;
    }
    if (empty) empty.classList.add("hidden");
    tbody.innerHTML = list.map(function (s) {
      return '<tr>' +
        '<td><strong>' + esc(s.name) + '</strong><br><span class="muted">' + esc(s.platform) + ' • ID ' + esc(s.id) + '</span></td>' +
        '<td class="muted">' + esc(s.desc || "") + '</td>' +
        '<td>' + money(s.providerRate) + '</td>' +
        '<td><strong>' + money(s.price) + '</strong></td>' +
        '<td>' + fmtQty(s.min) + ' – ' + fmtQty(s.max) + '</td>' +
        '<td><button class="toggle' + (s.active !== false ? " on" : "") + '" data-toggle-service="' + s.id + '" aria-label="Toggle active"></button></td>' +
        '<td><div class="row-actions">' +
          '<button class="mini-btn" data-edit-service="' + s.id + '">Edit</button>' +
          '<button class="mini-btn danger" data-del-service="' + s.id + '">Delete</button>' +
        '</div></td>' +
      '</tr>';
    }).join("");

    tbody.querySelectorAll("[data-toggle-service]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var list = getServices();
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === Number(btn.getAttribute("data-toggle-service"))) {
            list[i].active = list[i].active === false ? true : false;
          }
        }
        saveServices(list); renderServices(); renderStats();
      });
    });
    tbody.querySelectorAll("[data-edit-service]").forEach(function (btn) {
      btn.addEventListener("click", function () { startEditService(Number(btn.getAttribute("data-edit-service"))); });
    });
    tbody.querySelectorAll("[data-del-service]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!confirm("Delete this service? Orders already placed for it are not affected.")) return;
        var id = Number(btn.getAttribute("data-del-service"));
        saveServices(getServices().filter(function (s) { return s.id !== id; }));
        renderServices(); renderStats(); toast("Service deleted.");
      });
    });
  }

  function startEditService(id) {
    var list = getServices();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        editingServiceId = id;
        setVal("svc-platform", list[i].platform);
        setVal("svc-name", list[i].name);
        setVal("svc-desc", list[i].desc);
        setVal("svc-rate", list[i].providerRate);
        setVal("svc-price", list[i].price);
        setVal("svc-min", list[i].min);
        setVal("svc-max", list[i].max);
        setVal("svc-provider-id", list[i].providerServiceId || list[i].id);
        var btn = document.getElementById("svc-save");
        if (btn) btn.textContent = "Update Service";
        var cancel = document.getElementById("svc-cancel");
        if (cancel) cancel.classList.remove("hidden");
        document.getElementById("service-form").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
  }
  function setVal(id, v) { var el = document.getElementById(id); if (el) el.value = v; }
  function getVal(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }

  function saveServiceForm(e) {
    e.preventDefault();
    var platform = getVal("svc-platform");
    var name = getVal("svc-name");
    var desc = getVal("svc-desc");
    var rate = parseFloat(getVal("svc-rate"));
    var price = parseFloat(getVal("svc-price"));
    var min = parseInt(getVal("svc-min"), 10);
    var max = parseInt(getVal("svc-max"), 10);
    var providerId = getVal("svc-provider-id");
    if (!platform || !name || isNaN(price) || isNaN(min) || isNaN(max)) {
      toast("Fill platform, name, price, min and max.");
      return;
    }
    var list = getServices();
    if (editingServiceId !== null) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === editingServiceId) {
          list[i].platform = platform; list[i].name = name; list[i].desc = desc;
          list[i].providerRate = isNaN(rate) ? list[i].providerRate : rate;
          list[i].price = price; list[i].min = min; list[i].max = max;
          list[i].providerServiceId = providerId || list[i].id;
        }
      }
      toast("Service updated.");
    } else {
      var newId = list.length ? Math.max.apply(null, list.map(function (s) { return s.id; })) + 1 : 1001;
      list.push({
        id: newId, platform: platform, name: name, desc: desc,
        providerRate: isNaN(rate) ? price : rate, price: price,
        min: min, max: max, active: true, providerServiceId: providerId || newId
      });
      toast("Service added.");
    }
    saveServices(list);
    editingServiceId = null;
    document.getElementById("service-form").reset();
    var btn = document.getElementById("svc-save");
    if (btn) btn.textContent = "Add Service";
    var cancel = document.getElementById("svc-cancel");
    if (cancel) cancel.classList.add("hidden");
    renderServices(); renderStats();
  }

  function seedDemoServices() {
    if (getServices().length) return;
    // Copy the demo list from the storefront defaults by loading app.js data
    // (kept in sync manually — same 16 services as app.js DEMO_SERVICES).
    var demo = [
      { id: 1001, platform: "Instagram", name: "Instagram Followers", desc: "Real-looking followers with gradual delivery. No password needed.", price: 89, providerRate: 45, min: 100, max: 100000, active: true },
      { id: 1002, platform: "Instagram", name: "Instagram Likes", desc: "Instant likes on any post or reel. Fast start, natural drip.", price: 29, providerRate: 12, min: 50, max: 50000, active: true },
      { id: 1003, platform: "Instagram", name: "Instagram Reel Views", desc: "Boost your reels into explore with high-retention views.", price: 19, providerRate: 8, min: 500, max: 1000000, active: true },
      { id: 1004, platform: "Instagram", name: "Instagram Story Views", desc: "Story views that make your profile look active and popular.", price: 24, providerRate: 10, min: 100, max: 100000, active: true },
      { id: 2001, platform: "YouTube", name: "YouTube Views", desc: "High-retention views to push your videos in search and suggested.", price: 149, providerRate: 80, min: 500, max: 500000, active: true },
      { id: 2002, platform: "YouTube", name: "YouTube Subscribers", desc: "Grow your subscriber count steadily. Safe, gradual delivery.", price: 399, providerRate: 220, min: 100, max: 50000, active: true },
      { id: 2003, platform: "YouTube", name: "YouTube Watch Hours", desc: "4000-hour watch time packages to help reach monetisation.", price: 899, providerRate: 500, min: 100, max: 4000, active: true },
      { id: 2004, platform: "YouTube", name: "YouTube Likes", desc: "Likes that improve ranking and social proof on any video.", price: 49, providerRate: 22, min: 50, max: 100000, active: true },
      { id: 3001, platform: "TikTok", name: "TikTok Followers", desc: "Fast followers to grow your TikTok presence and credibility.", price: 69, providerRate: 35, min: 100, max: 100000, active: true },
      { id: 3002, platform: "TikTok", name: "TikTok Likes", desc: "Likes on any TikTok video. Instant start after ordering.", price: 25, providerRate: 10, min: 50, max: 200000, active: true },
      { id: 3003, platform: "TikTok", name: "TikTok Video Views", desc: "Views that help your videos land on the For You page.", price: 15, providerRate: 6, min: 1000, max: 5000000, active: true },
      { id: 4001, platform: "Facebook", name: "Facebook Page Likes", desc: "Page likes and followers for brands, creators and businesses.", price: 79, providerRate: 40, min: 100, max: 100000, active: true },
      { id: 4002, platform: "Facebook", name: "Facebook Post Likes", desc: "Reactions and likes on any public Facebook post.", price: 39, providerRate: 18, min: 50, max: 100000, active: true },
      { id: 5001, platform: "Telegram", name: "Telegram Channel Members", desc: "Members for your channel or group. Real-looking accounts.", price: 119, providerRate: 65, min: 100, max: 100000, active: true },
      { id: 5002, platform: "Telegram", name: "Telegram Post Views", desc: "Views on your latest channel posts. Delivered within minutes.", price: 12, providerRate: 5, min: 100, max: 500000, active: true },
      { id: 6001, platform: "Spotify", name: "Spotify Plays", desc: "Streams for your tracks to boost charts and discovery.", price: 99, providerRate: 55, min: 1000, max: 1000000, active: true }
    ];
    saveServices(demo);
  }

  /* ---------- Orders tab ---------- */
  var STATUSES = ["Pending", "Processing", "Completed", "Cancelled"];

  function renderOrders() {
    var tbody = document.getElementById("orders-body");
    var empty = document.getElementById("orders-empty");
    if (!tbody) return;
    var list = getOrders();
    if (!list.length) {
      tbody.innerHTML = "";
      if (empty) empty.classList.remove("hidden");
      return;
    }
    if (empty) empty.classList.add("hidden");
    tbody.innerHTML = list.map(function (o) {
      var d = new Date(o.createdAt);
      return '<tr>' +
        '<td><strong>' + esc(o.id) + '</strong><br><span class="muted">' + d.toLocaleString("en-IN") + '</span></td>' +
        '<td>' + esc(o.serviceName) + '<br><span class="muted">' + esc(o.link) + '</span></td>' +
        '<td>' + fmtQty(o.quantity) + '</td>' +
        '<td><strong>' + money(o.total) + '</strong></td>' +
        '<td><span class="status-pill status-' + esc(o.status) + '">' + esc(o.status) + '</span>' +
          (o.providerOrderId ? '<br><span class="muted">Provider: ' + esc(o.providerOrderId) + '</span>' : '') + '</td>' +
        '<td><div class="row-actions">' +
          '<select data-status-for="' + esc(o.id) + '" style="width:auto;padding:6px 8px;font-size:13px;">' +
            STATUSES.map(function (st) { return '<option value="' + st + '"' + (st === o.status ? " selected" : "") + '>' + st + '</option>'; }).join("") +
          '</select>' +
          '<button class="mini-btn" data-send-provider="' + esc(o.id) + '">Send to Provider</button>' +
        '</div></td>' +
      '</tr>';
    }).join("");

    tbody.querySelectorAll("[data-status-for]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var id = sel.getAttribute("data-status-for");
        var list = getOrders();
        for (var i = 0; i < list.length; i++) if (list[i].id === id) list[i].status = sel.value;
        saveOrders(list);
        renderOrders(); renderStats();
        toast("Order " + id + " → " + sel.value);
      });
    });
    tbody.querySelectorAll("[data-send-provider]").forEach(function (btn) {
      btn.addEventListener("click", function () { sendToProvider(btn.getAttribute("data-send-provider"), btn); });
    });
  }

  function providerPost(params) {
    var s = getSettings();
    if (!s.apiUrl || !s.apiKey) return Promise.reject(new Error("API not configured"));
    var body = new URLSearchParams();
    body.append("key", s.apiKey);
    Object.keys(params).forEach(function (k) { body.append(k, params[k]); });
    return fetch(s.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString()
    }).then(function (res) { return res.json(); });
  }

  function sendToProvider(orderId, btn) {
    var s = getSettings();
    if (!s.apiUrl || !s.apiKey) {
      toast("Set the provider API URL and key in Settings first.");
      return;
    }
    var list = getOrders();
    var order = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === orderId) order = list[i];
    if (!order) return;
    if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
    var serviceId = order.serviceId;
    var services = getServices();
    for (var j = 0; j < services.length; j++) {
      if (services[j].id === order.serviceId && services[j].providerServiceId) serviceId = services[j].providerServiceId;
    }
    providerPost({ action: "add", service: serviceId, link: order.link, quantity: order.quantity })
      .then(function (res) {
        if (res && res.order) {
          order.providerOrderId = String(res.order);
          order.status = "Processing";
          saveOrders(list);
          renderOrders(); renderStats();
          toast("Sent to provider. Provider order ID: " + res.order);
        } else {
          toast("Provider replied: " + JSON.stringify(res).slice(0, 120));
        }
      })
      .catch(function (err) {
        toast("Could not reach provider (" + (err && err.message ? err.message : "network/CORS") + "). Order stays local.");
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = "Send to Provider"; }
      });
  }

  /* ---------- Settings tab ---------- */
  function renderSettings() {
    var s = getSettings();
    setVal("set-brand", s.brand);
    setVal("set-tagline", s.tagline);
    setVal("set-announcement", s.announcement);
    setVal("set-margin", s.margin);
    setVal("set-api-url", s.apiUrl);
    setVal("set-api-key", s.apiKey);
    renderSwatches();
    var keyNote = document.getElementById("api-key-note");
    if (keyNote) keyNote.textContent = s.apiKey
      ? "API key is saved in THIS browser only (localStorage). It is never written into any file or the repo."
      : "No API key saved yet. Enter it above — it stays in this browser only.";
  }

  function renderSwatches() {
    var wrap = document.getElementById("accent-swatches");
    if (!wrap) return;
    var current = getSettings().accent;
    wrap.innerHTML = Object.keys(ACCENTS).map(function (key) {
      var a = ACCENTS[key];
      return '<div class="swatch' + (key === current ? " selected" : "") + '" data-accent="' + key + '" style="background:' + a[2] + '" title="' + key + '"></div>';
    }).join("");
    wrap.querySelectorAll("[data-accent]").forEach(function (el) {
      el.addEventListener("click", function () {
        var s = getSettings();
        s.accent = el.getAttribute("data-accent");
        saveSettings(s);
        applyAccent();
        renderSwatches();
        toast("Accent theme updated.");
      });
    });
  }

  function saveSettingsForm(e) {
    e.preventDefault();
    var s = getSettings();
    s.brand = getVal("set-brand") || "BoostPanel";
    s.tagline = getVal("set-tagline");
    s.announcement = getVal("set-announcement");
    var m = parseFloat(getVal("set-margin"));
    s.margin = isNaN(m) ? 100 : m;
    s.apiUrl = getVal("set-api-url");
    s.apiKey = getVal("set-api-key");
    saveSettings(s);
    var brandEl = document.getElementById("admin-brand");
    if (brandEl) brandEl.textContent = s.brand;
    renderSettings();
    toast("Settings saved.");
  }

  function applyMargin() {
    var s = getSettings();
    var list = getServices();
    if (!list.length) { toast("No services to update."); return; }
    var m = Number(s.margin) || 0;
    list.forEach(function (svc) {
      svc.price = Math.round((Number(svc.providerRate) * (1 + m / 100)) * 100) / 100;
    });
    saveServices(list);
    renderServices();
    toast("Selling prices recalculated from provider rates at +" + m + "% margin.");
  }

  function changePassword(e) {
    e.preventDefault();
    var cur = getVal("pw-current");
    var next = getVal("pw-new");
    var again = getVal("pw-confirm");
    var creds = adminCreds();
    if (cur !== creds.pass) { toast("Current password is wrong."); return; }
    if (!next || next.length < 6) { toast("New password must be at least 6 characters."); return; }
    if (next !== again) { toast("New passwords do not match."); return; }
    lsSet("bp_admin_creds", { id: creds.id, pass: next });
    document.getElementById("pw-form").reset();
    toast("Admin password changed (saved in this browser).");
  }

  /* ---------- Export / Import ---------- */
  function exportData() {
    var data = {
      exportedAt: new Date().toISOString(),
      settings: getSettings(),
      services: getServices(),
      orders: getOrders()
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "boostpanel-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("Backup downloaded.");
  }

  function importData(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (data.settings) saveSettings(Object.assign(getSettings(), data.settings));
        if (Array.isArray(data.services) && data.services.length) saveServices(data.services);
        if (Array.isArray(data.orders)) saveOrders(data.orders);
        applyAccent();
        renderAll();
        toast("Backup imported.");
      } catch (err) {
        toast("Invalid backup file.");
      }
    };
    reader.readAsText(file);
  }

  /* ---------- Tabs ---------- */
  function initTabs() {
    document.querySelectorAll("[data-admin-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tab = btn.getAttribute("data-admin-tab");
        document.querySelectorAll("[data-admin-tab]").forEach(function (b) { b.classList.toggle("active", b === btn); });
        document.querySelectorAll(".admin-tab-panel").forEach(function (p) {
          p.classList.toggle("hidden", p.getAttribute("data-panel") !== tab);
        });
      });
    });
  }

  function renderAll() {
    applyAccent();
    renderStats();
    renderServices();
    renderOrders();
    renderSettings();
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    applyAccent();
    seedDemoServices();

    var loginForm = document.getElementById("login-form");
    if (loginForm) loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var id = getVal("login-id");
      var pass = getVal("login-pass");
      var creds = adminCreds();
      var err = document.getElementById("login-error");
      if (id === creds.id && pass === creds.pass) {
        sessionStorage.setItem("bp_admin_auth", "1");
        if (err) err.classList.add("hidden");
        showDashboard();
      } else {
        if (err) { err.textContent = "Wrong ID or password."; err.classList.remove("hidden"); }
      }
    });

    var logout = document.getElementById("logout-btn");
    if (logout) logout.addEventListener("click", function () {
      sessionStorage.removeItem("bp_admin_auth");
      showLogin();
      toast("Logged out.");
    });

    var svcForm = document.getElementById("service-form");
    if (svcForm) svcForm.addEventListener("submit", saveServiceForm);
    var svcCancel = document.getElementById("svc-cancel");
    if (svcCancel) svcCancel.addEventListener("click", function () {
      editingServiceId = null;
      svcForm.reset();
      var btn = document.getElementById("svc-save");
      if (btn) btn.textContent = "Add Service";
      svcCancel.classList.add("hidden");
    });

    var setForm = document.getElementById("settings-form");
    if (setForm) setForm.addEventListener("submit", saveSettingsForm);
    var marginBtn = document.getElementById("apply-margin");
    if (marginBtn) marginBtn.addEventListener("click", applyMargin);

    var pwForm = document.getElementById("pw-form");
    if (pwForm) pwForm.addEventListener("submit", changePassword);

    var exportBtn = document.getElementById("export-btn");
    if (exportBtn) exportBtn.addEventListener("click", exportData);
    var importInput = document.getElementById("import-file");
    if (importInput) importInput.addEventListener("change", function () {
      importData(importInput.files[0]);
      importInput.value = "";
    });

    initTabs();
    if (isLoggedIn()) showDashboard();
    else showLogin();
  });
})();
