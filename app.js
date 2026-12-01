/* ============================================================
   BoostPanel — storefront logic (index.html)
   Demo mode by default. Orders are stored in localStorage.
   If the admin has configured a provider API (Admin → Settings),
   orders are ALSO sent to the provider API. CORS may block the
   browser call — in that case the local order is kept and the
   admin processes it from the Admin Panel.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Demo services (overridden by admin-saved services) ---------- */
  var DEMO_SERVICES = [
    { id: 1001, platform: "Instagram", name: "Instagram Followers", desc: "Real-looking followers with gradual delivery. No password needed.", price: 89,  providerRate: 45, min: 100,   max: 100000, active: true },
    { id: 1002, platform: "Instagram", name: "Instagram Likes", desc: "Instant likes on any post or reel. Fast start, natural drip.", price: 29,  providerRate: 12, min: 50,    max: 50000,  active: true },
    { id: 1003, platform: "Instagram", name: "Instagram Reel Views", desc: "Boost your reels into explore with high-retention views.", price: 19,  providerRate: 8,  min: 500,   max: 1000000, active: true },
    { id: 1004, platform: "Instagram", name: "Instagram Story Views", desc: "Story views that make your profile look active and popular.", price: 24,  providerRate: 10, min: 100,   max: 100000, active: true },
    { id: 2001, platform: "YouTube", name: "YouTube Views", desc: "High-retention views to push your videos in search and suggested.", price: 149, providerRate: 80, min: 500,   max: 500000, active: true },
    { id: 2002, platform: "YouTube", name: "YouTube Subscribers", desc: "Grow your subscriber count steadily. Safe, gradual delivery.", price: 399, providerRate: 220, min: 100,  max: 50000,  active: true },
    { id: 2003, platform: "YouTube", name: "YouTube Watch Hours", desc: "4000-hour watch time packages to help reach monetisation.", price: 899, providerRate: 500, min: 100, max: 4000,   active: true },
    { id: 2004, platform: "YouTube", name: "YouTube Likes", desc: "Likes that improve ranking and social proof on any video.", price: 49,  providerRate: 22, min: 50,    max: 100000, active: true },
    { id: 3001, platform: "TikTok", name: "TikTok Followers", desc: "Fast followers to grow your TikTok presence and credibility.", price: 69,  providerRate: 35, min: 100,   max: 100000, active: true },
    { id: 3002, platform: "TikTok", name: "TikTok Likes", desc: "Likes on any TikTok video. Instant start after ordering.", price: 25,  providerRate: 10, min: 50,    max: 200000, active: true },
    { id: 3003, platform: "TikTok", name: "TikTok Video Views", desc: "Views that help your videos land on the For You page.", price: 15,  providerRate: 6,  min: 1000,  max: 5000000, active: true },
    { id: 4001, platform: "Facebook", name: "Facebook Page Likes", desc: "Page likes and followers for brands, creators and businesses.", price: 79,  providerRate: 40, min: 100,   max: 100000, active: true },
    { id: 4002, platform: "Facebook", name: "Facebook Post Likes", desc: "Reactions and likes on any public Facebook post.", price: 39,  providerRate: 18, min: 50,    max: 100000, active: true },
    { id: 5001, platform: "Telegram", name: "Telegram Channel Members", desc: "Members for your channel or group. Real-looking accounts.", price: 119, providerRate: 65, min: 100,   max: 100000, active: true },
    { id: 5002, platform: "Telegram", name: "Telegram Post Views", desc: "Views on your latest channel posts. Delivered within minutes.", price: 12,  providerRate: 5,  min: 100,   max: 500000, active: true },
    { id: 6001, platform: "Spotify", name: "Spotify Plays", desc: "Streams for your tracks to boost charts and discovery.", price: 99,  providerRate: 55, min: 1000,  max: 1000000, active: true }
  ];

  /* ---------- Storage helpers ---------- */
  function lsGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full/blocked */ }
  }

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
      announcement: stored.announcement || ""
    };
  }

  function getServices() {
    var saved = lsGet("bp_services", null);
    if (saved && saved.length) return saved;
    return DEMO_SERVICES;
  }

  function getOrders() { return lsGet("bp_orders", []); }
  function saveOrders(orders) { lsSet("bp_orders", orders); }

  function nextOrderId() {
    var n = lsGet("bp_order_counter", 1000) + 1;
    lsSet("bp_order_counter", n);
    return "BP-" + n;
  }

  function money(n) {
    var cur = getSettings().currency;
    return cur + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }

  /* ---------- Accent presets ---------- */
  var ACCENTS = {
    "violet-cyan": ["#8b5cf6", "#22d3ee"],
    "pink-orange": ["#ec4899", "#f97316"],
    "green-teal": ["#10b981", "#14b8a6"],
    "blue-indigo": ["#3b82f6", "#6366f1"],
    "red-gold": ["#ef4444", "#f59e0b"]
  };

  function applySettings() {
    var s = getSettings();
    var accent = ACCENTS[s.accent] || ACCENTS["violet-cyan"];
    document.documentElement.style.setProperty("--accent-1", accent[0]);
    document.documentElement.style.setProperty("--accent-2", accent[1]);
    document.querySelectorAll("[data-brand]").forEach(function (el) { el.textContent = s.brand; });
    var tag = document.getElementById("hero-tagline");
    if (tag) tag.textContent = s.tagline;
    var ann = document.getElementById("announce-bar");
    if (ann) {
      if (s.announcement) { ann.textContent = s.announcement; ann.classList.add("show"); }
      else ann.classList.remove("show");
    }
    document.title = s.brand + " — SMM Panel | Instagram, YouTube, TikTok & More";
  }

  /* ---------- Service grid + filters ---------- */
  var currentFilter = "All";

  function platformClass(p) { return p.toLowerCase().replace(/\s+/g, ""); }

  function renderServices() {
    var grid = document.getElementById("services-grid");
    if (!grid) return;
    var list = getServices().filter(function (s) { return s.active !== false; });
    if (currentFilter !== "All") list = list.filter(function (s) { return s.platform === currentFilter; });
    if (!list.length) {
      grid.innerHTML = '<p class="empty-note">No services in this category yet. Check back soon.</p>';
      return;
    }
    grid.innerHTML = list.map(function (s) {
      return '' +
        '<div class="service-card">' +
          '<span class="platform-badge ' + platformClass(s.platform) + '">' + esc(s.platform) + '</span>' +
          '<h3>' + esc(s.name) + '</h3>' +
          '<p class="desc">' + esc(s.desc) + '</p>' +
          '<div class="service-meta"><span>Min: ' + fmtQty(s.min) + '</span><span>Max: ' + fmtQty(s.max) + '</span></div>' +
          '<div class="service-price">' + money(s.price) + ' <span>/ 1000</span></div>' +
          '<button class="btn btn-block" data-order-service="' + s.id + '">Order Now</button>' +
        '</div>';
    }).join("");

    grid.querySelectorAll("[data-order-service]").forEach(function (btn) {
      btn.addEventListener("click", function () { selectService(Number(btn.getAttribute("data-order-service"))); });
    });
  }

  function fmtQty(n) { return Number(n).toLocaleString("en-IN"); }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderFilterTabs() {
    var wrap = document.getElementById("filter-tabs");
    if (!wrap) return;
    var platforms = ["All"];
    getServices().forEach(function (s) {
      if (s.active !== false && platforms.indexOf(s.platform) === -1) platforms.push(s.platform);
    });
    wrap.innerHTML = platforms.map(function (p) {
      return '<button class="tab' + (p === currentFilter ? " active" : "") + '" data-filter="' + esc(p) + '">' + esc(p) + '</button>';
    }).join("");
    wrap.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentFilter = btn.getAttribute("data-filter");
        renderFilterTabs();
        renderServices();
      });
    });
  }

  /* ---------- Order form ---------- */
  function fillServiceSelect() {
    var sel = document.getElementById("order-service");
    if (!sel) return;
    var list = getServices().filter(function (s) { return s.active !== false; });
    sel.innerHTML = list.map(function (s) {
      return '<option value="' + s.id + '">' + esc(s.platform) + ' — ' + esc(s.name) + ' (' + money(s.price) + ' / 1000)</option>';
    }).join("");
  }

  function selectedService() {
    var sel = document.getElementById("order-service");
    if (!sel) return null;
    var id = Number(sel.value);
    var list = getServices();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function updatePrice() {
    var s = selectedService();
    var qtyEl = document.getElementById("order-qty");
    var totalEl = document.getElementById("order-total");
    var rateEl = document.getElementById("order-rate");
    var hintEl = document.getElementById("order-hint");
    if (!s || !qtyEl || !totalEl) return;
    var qty = parseInt(qtyEl.value, 10);
    if (isNaN(qty) || qty < 0) qty = 0;
    var total = (qty / 1000) * s.price;
    totalEl.textContent = money(total);
    if (rateEl) rateEl.textContent = money(s.price) + " per 1000";
    if (hintEl) {
      if (qty > 0 && qty < s.min) hintEl.textContent = "Minimum quantity for this service is " + fmtQty(s.min) + ".";
      else if (qty > s.max) hintEl.textContent = "Maximum quantity for this service is " + fmtQty(s.max) + ".";
      else hintEl.textContent = "";
    }
    qtyEl.min = s.min;
    qtyEl.max = s.max;
    qtyEl.placeholder = "Min " + fmtQty(s.min) + " — Max " + fmtQty(s.max);
  }

  function selectService(id) {
    var sel = document.getElementById("order-service");
    if (sel) sel.value = String(id);
    updatePrice();
    var form = document.getElementById("order");
    if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
    var link = document.getElementById("order-link");
    if (link) link.focus({ preventScroll: true });
  }

  /* ---------- Provider API ---------- */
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

  /* ---------- Submit order ---------- */
  function submitOrder(e) {
    e.preventDefault();
    var s = selectedService();
    if (!s) return;
    var link = document.getElementById("order-link").value.trim();
    var qty = parseInt(document.getElementById("order-qty").value, 10);
    var name = (document.getElementById("order-name").value || "").trim();
    var err = document.getElementById("order-error");
    function fail(msg) { if (err) { err.textContent = msg; err.classList.remove("hidden"); } }

    if (!link) return fail("Please paste your profile or post link.");
    if (!/^https?:\/\//i.test(link)) return fail("Link must start with http:// or https://");
    if (isNaN(qty) || qty < s.min) return fail("Quantity must be at least " + fmtQty(s.min) + " for this service.");
    if (qty > s.max) return fail("Quantity cannot be more than " + fmtQty(s.max) + " for this service.");
    if (err) err.classList.add("hidden");

    var total = (qty / 1000) * s.price;
    var order = {
      id: nextOrderId(),
      serviceId: s.id,
      serviceName: s.platform + " — " + s.name,
      link: link,
      quantity: qty,
      total: Math.round(total * 100) / 100,
      customerName: name,
      status: "Pending",
      providerOrderId: null,
      createdAt: new Date().toISOString()
    };
    var orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);

    // Try the provider API in the background; local order is safe either way.
    providerPost({ action: "add", service: s.id, link: link, quantity: qty })
      .then(function (res) {
        if (res && res.order) {
          order.providerOrderId = String(res.order);
          order.status = "Processing";
          var all = getOrders();
          for (var i = 0; i < all.length; i++) if (all[i].id === order.id) all[i] = order;
          saveOrders(all);
          var note = document.getElementById("success-note");
          if (note) note.textContent = "Sent to provider. Provider order ID: " + order.providerOrderId;
        }
      })
      .catch(function () {
        var note = document.getElementById("success-note");
        if (note) note.textContent = "Order saved — the admin will process it shortly.";
      });

    showSuccess(order);
  }

  function showSuccess(order) {
    var form = document.getElementById("order-form");
    var box = document.getElementById("order-success");
    var idEl = document.getElementById("success-order-id");
    var detEl = document.getElementById("success-details");
    var note = document.getElementById("success-note");
    if (note) note.textContent = "Order saved — the admin will process it shortly.";
    if (idEl) idEl.textContent = order.id;
    if (detEl) detEl.textContent = order.serviceName + "  •  Qty " + fmtQty(order.quantity) + "  •  Total " + money(order.total);
    if (form) form.classList.add("hidden");
    if (box) box.classList.remove("hidden");
    if (box) box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function resetOrderForm() {
    var form = document.getElementById("order-form");
    var box = document.getElementById("order-success");
    if (form) { form.reset(); form.classList.remove("hidden"); }
    if (box) box.classList.add("hidden");
    updatePrice();
  }

  /* ---------- Track order ---------- */
  function trackOrder(e) {
    e.preventDefault();
    var input = document.getElementById("track-id");
    var result = document.getElementById("track-result");
    if (!input || !result) return;
    var id = input.value.trim();
    if (!id) { result.innerHTML = '<p class="empty-note">Enter an order ID to track it.</p>'; return; }

    var local = null;
    var orders = getOrders();
    for (var i = 0; i < orders.length; i++) if (orders[i].id.toLowerCase() === id.toLowerCase()) local = orders[i];

    result.innerHTML = '<p class="empty-note">Checking status…</p>';

    function render(order, live) {
      var d = new Date(order.createdAt);
      result.innerHTML =
        '<span class="status-pill status-' + esc(order.status) + '">' + esc(order.status) + '</span>' +
        '<dl class="kv">' +
          '<dt>Order ID</dt><dd><strong>' + esc(order.id) + '</strong></dd>' +
          '<dt>Service</dt><dd>' + esc(order.serviceName) + '</dd>' +
          '<dt>Link</dt><dd>' + esc(order.link) + '</dd>' +
          '<dt>Quantity</dt><dd>' + fmtQty(order.quantity) + '</dd>' +
          '<dt>Total</dt><dd>' + money(order.total) + '</dd>' +
          (order.providerOrderId ? '<dt>Provider ID</dt><dd>' + esc(order.providerOrderId) + '</dd>' : '') +
          '<dt>Placed</dt><dd>' + d.toLocaleString("en-IN") + '</dd>' +
          (live ? '<dt>Source</dt><dd>Live provider status</dd>' : '<dt>Source</dt><dd>Panel records</dd>') +
        '</dl>';
    }

    var settings = getSettings();
    if (settings.apiUrl && settings.apiKey && local && local.providerOrderId) {
      providerPost({ action: "status", order: local.providerOrderId })
        .then(function (res) {
          if (res && res.status) {
            var map = { pending: "Pending", inprogress: "Processing", processing: "Processing", completed: "Completed", canceled: "Cancelled", cancelled: "Cancelled", partial: "Processing" };
            var st = map[String(res.status).toLowerCase()] || "Processing";
            local.status = st;
            var all = getOrders();
            for (var j = 0; j < all.length; j++) if (all[j].id === local.id) all[j] = local;
            saveOrders(all);
            render(local, true);
          } else if (local) render(local, false);
          else result.innerHTML = '<p class="empty-note">No order found with ID ' + esc(id) + '.</p>';
        })
        .catch(function () { if (local) render(local, false); else result.innerHTML = '<p class="empty-note">No order found with ID ' + esc(id) + '.</p>'; });
    } else if (local) {
      render(local, false);
    } else {
      result.innerHTML = '<p class="empty-note">No order found with ID ' + esc(id) + '. Check the ID and try again.</p>';
    }
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    document.querySelectorAll(".faq-item").forEach(function (item) {
      var q = item.querySelector(".faq-q");
      if (!q) return;
      q.addEventListener("click", function () {
        var open = item.classList.contains("open");
        document.querySelectorAll(".faq-item.open").forEach(function (o) { o.classList.remove("open"); });
        if (!open) item.classList.add("open");
      });
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    applySettings();
    renderFilterTabs();
    renderServices();
    fillServiceSelect();
    updatePrice();
    initFaq();

    var sel = document.getElementById("order-service");
    if (sel) sel.addEventListener("change", updatePrice);
    var qty = document.getElementById("order-qty");
    if (qty) qty.addEventListener("input", updatePrice);
    var form = document.getElementById("order-form");
    if (form) form.addEventListener("submit", submitOrder);
    var again = document.getElementById("order-again");
    if (again) again.addEventListener("click", resetOrderForm);
    var track = document.getElementById("track-form");
    if (track) track.addEventListener("submit", trackOrder);

    // Hero stats
    var completed = lsGet("bp_completed_count", 12840);
    var el = document.getElementById("stat-orders");
    if (el) el.textContent = Number(completed).toLocaleString("en-IN") + "+";
    var svc = document.getElementById("stat-services");
    if (svc) svc.textContent = getServices().filter(function (s) { return s.active !== false; }).length + "+";
  });
})();
