/* =========================================================
   SCOPONE · Montalcino — script común a todas las páginas
   - idiomas (italiano principal, español, inglés)
   - cabecera y pie compartidos, menú móvil
   - interruptor día / noche (animaciones en theme.js)
   - emblema 3D y botellas dibujadas en SVG
   - carrito (localStorage) y verificación de edad
   ========================================================= */
(function () {
  "use strict";

  const PRODUCTS = window.SCOPONE_PRODUCTS || [];
  const DICT = window.SCOPONE_I18N || {};
  const LANGS = [
    { code: "it", name: "Italiano", locale: "it-IT" },
    { code: "es", name: "Español", locale: "es-ES" },
    { code: "en", name: "English", locale: "en-GB" }
  ];
  const page = document.body.dataset.page || "";

  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* sin almacenamiento */ } }
  };

  /* ---------- Idiomas ---------- */
  // El idioma lo da la carpeta (/it, /es, /en) y el atributo lang del documento
  let lang = LANGS.some((x) => x.code === document.documentElement.lang) ? document.documentElement.lang : "it";
  try { localStorage.setItem("scopone_lang", lang); } catch (e) { /* sin almacenamiento */ }
  const fileName = () => (location.pathname.split("/").pop() || "index.html");
  const langHref = (code) => `../${code}/${fileName()}${location.search}${location.hash}`;
  const locale = () => LANGS.find((x) => x.code === lang).locale;
  const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function t(key, vars) {
    const e = DICT[key];
    let s = e ? (e[lang] || e.it) : key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }
  const L = (v) => (v && typeof v === "object" ? (v[lang] || v.it) : v);
  const euro = (n) => new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR" }).format(n);

  function applyStatic(scope) {
    const root = scope || document;
    root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(";").forEach((pair) => { const [a, k] = pair.split(":"); el.setAttribute(a, t(k)); });
    });

  }

  function setLang(code) {
    if (code === lang || !LANGS.some((x) => x.code === code)) return;
    try { localStorage.setItem("scopone_lang", code); } catch (e) { /* sin almacenamiento */ }
    location.href = langHref(code);
  }

  /* ---------- Emblema ---------- */
  function emblemFlat() {
    return `<svg viewBox="0 0 60 100" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="56" height="96" rx="28" fill="none" stroke="currentColor" stroke-width="2.2"/>
      <text x="30" y="64" text-anchor="middle" font-family="Great Vibes, cursive" font-size="58" fill="currentColor">S</text>
    </svg>`;
  }

  function buildEmblem3D(el) {
    const depth = parseInt(getComputedStyle(el).getPropertyValue("--depth"), 10) || 12;
    let layers = "";
    for (let i = depth; i >= 1; i--) layers += `<span class="emblem3d__layer" style="--i:${i}"></span>`;
    el.innerHTML = `<div class="emblem3d__body">${layers}
      <div class="emblem3d__face">
        <svg viewBox="0 0 60 100" aria-hidden="true" focusable="false">
          <rect x="6" y="6" width="48" height="88" rx="24" fill="none" stroke="#8C6646" stroke-width="1"/>
          <text x="30" y="66" text-anchor="middle" font-family="Great Vibes, cursive" font-size="58" fill="#6B4730">S</text>
        </svg>
      </div></div>`;
    el.setAttribute("role", "img");

    // Inclinación con el ratón (solo dispositivos con puntero fino, para no cargar el móvil)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const zone = el.closest("section, .age-gate__box") || el;
    const max = 22;
    let raf = 0;
    zone.addEventListener("pointermove", (ev) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const clamp = (v) => Math.max(-1, Math.min(1, v));
        const dx = clamp((ev.clientX - (r.left + r.width / 2)) / (zone.clientWidth / 2));
        const dy = clamp((ev.clientY - (r.top + r.height / 2)) / (zone.clientHeight / 2));
        el.classList.add("is-tracking");
        el.style.setProperty("--ry", (dx * max).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-dy * max * .7).toFixed(2) + "deg");
        el.style.setProperty("--mx", (50 - dx * 35).toFixed(1) + "%");
        el.style.setProperty("--my", (30 - dy * 25).toFixed(1) + "%");
      });
    });
    zone.addEventListener("pointerleave", () => {
      el.classList.remove("is-tracking");
      ["--rx", "--ry"].forEach((p) => el.style.setProperty(p, "0deg"));
      el.style.setProperty("--mx", "35%");
      el.style.setProperty("--my", "25%");
    });
  }

  /* ---------- Botella en SVG ---------- */
  let bottleSeq = 0;
  function bottleSVG(p) {
    const id = "b" + (++bottleSeq);
    const title = `${L(p.name)} ${L(p.vintage)}`;
    return `<svg viewBox="0 0 90 310" role="img" aria-label="${escape(t("wine.bottle", { x: title }))}">
      <defs>
        <linearGradient id="${id}g" x1="0" x2="1">
          <stop offset="0" stop-color="#140D08"/><stop offset=".28" stop-color="#3B2A1D"/>
          <stop offset=".42" stop-color="#5A4331"/><stop offset=".6" stop-color="#22170F"/><stop offset="1" stop-color="#0E0905"/>
        </linearGradient>
        <linearGradient id="${id}c" x1="0" x2="1">
          <stop offset="0" stop-color="${p.capsule}" stop-opacity=".75"/><stop offset=".4" stop-color="${p.capsule}"/><stop offset="1" stop-color="#140D08"/>
        </linearGradient>
      </defs>
      <path d="M36 6h18v74c0 18 26 28 26 52v164c0 6-4 10-10 10H20c-6 0-10-4-10-10V132c0-24 26-34 26-52Z" fill="url(#${id}g)"/>
      <path d="M35 4h20v62H35z" fill="url(#${id}c)"/>
      <rect x="35" y="4" width="20" height="4" fill="#000" opacity=".25"/>
      <rect x="16" y="168" width="58" height="92" rx="1.5" fill="${p.label}"/>
      <rect x="20" y="172" width="50" height="84" fill="none" stroke="${p.ink}" stroke-opacity=".35" stroke-width=".6"/>
      <rect x="39" y="180" width="12" height="20" rx="6" fill="none" stroke="${p.ink}" stroke-width=".8"/>
      <text x="45" y="195.5" text-anchor="middle" font-family="Great Vibes, cursive" font-size="14" fill="${p.ink}">S</text>
      <text x="45" y="216" text-anchor="middle" font-family="Bodoni Moda, serif" font-size="8.6" font-weight="500" letter-spacing="1.4" fill="${p.ink}">SCOPONE</text>
      <text x="45" y="232" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="5.6" fill="${p.ink}">${escape(L(p.short))}</text>
      <text x="45" y="244" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="5" fill="${p.ink}" opacity=".75">${escape(L(p.vintage))}</text>
      <path d="M58 96c6 10 10 20 10 36v150" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none"/>
    </svg>`;
  }

  /* ---------- Iconos ---------- */
  const icons = {
    bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c1.2-3.6 4-5.4 7.2-5.4s6 1.8 7.2 5.4"/></svg>`,
    chevron: `<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m3 4.5 3 3 3-3"/></svg>`,
    moon: `<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>`,
    sun: `<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
    ig: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>`,
    fb: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z"/></svg>`,
    li: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 9h3v11H5zM6.5 4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4ZM10 9h2.9v1.5c.4-.8 1.4-1.7 3-1.7 3.1 0 3.6 2 3.6 4.7V20h-3v-5.7c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V20H10z"/></svg>`
  };

  /* ---------- Cabecera ---------- */
  const NAV = [
    ["historia.html", "nav.history", "historia"],
    ["vinedos.html", "nav.vineyards", "vinedos"],
    ["vinos.html", "nav.wines", "vinos"],
    ["hospitalidad.html", "nav.visits", "hospitalidad"],
    ["club.html", "nav.club", "club"],
    ["diario.html", "nav.journal", "diario"],
    ["tienda.html", "nav.shop", "tienda"],
    ["contacto.html", "nav.contact", "contacto"]
  ];
  const shopPages = ["tienda", "checkout", "pedido"];
  const parentOf = { brunello: "vinos" };

  const segHTML = () => `<div class="seg" role="group" aria-label="${t("ui.language")}">${LANGS.map((l) =>
    `<a href="${langHref(l.code)}" hreflang="${l.code}" data-lang="${l.code}" ${l.code === lang ? 'aria-current="true"' : ""} lang="${l.code}" title="${l.name}">${l.code.toUpperCase()}</a>`).join("")}</div>`;

  const themeLabel = () => (document.documentElement.dataset.theme === "night" ? t("ui.toDay") : t("ui.toNight"));

  // ¿Hay sesión? Se lee el token guardado por Supabase sin cargar la librería en cada página
  function sessionUser() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^sb-.+-auth-token$/.test(k)) {
          const v = JSON.parse(localStorage.getItem(k));
          const u = v && (v.user || (v.currentSession && v.currentSession.user));
          if (u) return u;
        }
      }
    } catch (e) { /* */ }
    return null;
  }
  function accountInner() {
    const u = sessionUser();
    if (!u) return icons.user;
    const name = (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || u.email || "?";
    return `<span class="account-initial">${escape(name.trim().charAt(0).toUpperCase())}</span>`;
  }

  function headerHTML() {
    const links = NAV.map(([href, key, k]) => {
      const current = k === page || parentOf[page] === k || (k === "tienda" && shopPages.includes(page));
      return `<a href="${href}"${current ? ' aria-current="page"' : ""}>${t(key)}</a>`;
    }).join("");
    return `
      <header class="site-header" id="header">
        <a class="skip-link" href="#main">${t("ui.skip")}</a>
        <div class="wrap">
          <a class="brand" href="index.html" aria-label="${t("ui.home")}">
            ${emblemFlat()}
            <span><span class="brand__name">SCOPONE</span><span class="brand__place">Montalcino</span></span>
          </a>
          <nav class="nav" id="nav" aria-label="${t("nav.main")}">
            <div class="nav__links">${links}</div>
            <div class="nav__extras"><a class="btn btn--ghost" href="account.html">${t("nav.account")}</a><p>${t("ui.language")}</p>${segHTML()}</div>
          </nav>
          <div class="header-actions">
            <div class="lang lang--desktop">
              <button class="icon-btn lang__btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="lang-menu" aria-label="${t("ui.language")}: ${LANGS.find((l) => l.code === lang).name}">${lang.toUpperCase()}${icons.chevron}</button>
              <ul class="lang__menu" id="lang-menu" hidden>
                ${LANGS.map((l) => `<li><a href="${langHref(l.code)}" hreflang="${l.code}" data-lang="${l.code}" lang="${l.code}" aria-current="${l.code === lang}">${l.name}<small>${l.code.toUpperCase()}</small></a></li>`).join("")}
              </ul>
            </div>
            <button class="icon-btn theme-btn" type="button" data-theme-toggle aria-label="${themeLabel()}" title="${themeLabel()}">${icons.moon}${icons.sun}</button>
            <a class="icon-btn account-btn" href="account.html" data-account-link aria-label="${t("ui.accountOpen")}" title="${t("ui.accountOpen")}">${accountInner()}</a>
            <button class="icon-btn" type="button" data-cart-open aria-label="${t("ui.cartOpen")}">
              ${icons.bag}<span class="cart-count" data-cart-count hidden>0</span>
            </button>
            <button class="icon-btn menu-toggle" type="button" aria-controls="nav" aria-expanded="false" aria-label="${t("ui.menuOpen")}">${icons.menu}</button>
          </div>
        </div>
      </header>`;
  }

  function renderHeader(opts = {}) {
    const old = document.getElementById("header") || document.getElementById("site-header");
    if (!old) return;
    old.outerHTML = headerHTML();
    updateHeaderSolid();
    if (opts.navOpen) setMenu(true);
  }

  /* ---------- Pie, carrito, toast ---------- */
  function footerHTML() {
    const year = new Date().getFullYear();
    return `
      <footer class="site-footer">
        <div class="wrap">
          <div class="footer-top">
            <div>
              <div class="footer-brand">
                ${emblemFlat()}
                <span><span class="brand__name">SCOPONE</span><span class="brand__place">Montalcino</span></span>
              </div>
              <p style="margin-top:1.25rem;max-width:32ch">${t("footer.tagline")}</p>
              <p class="wx-chip" data-weather aria-label="${t("wx.label")}"></p>
              <div class="social">
                <a href="#" aria-label="Instagram">${icons.ig}</a>
                <a href="#" aria-label="Facebook">${icons.fb}</a>
                <a href="#" aria-label="LinkedIn">${icons.li}</a>
              </div>
            </div>
            <div>
              <h2>${t("footer.estate")}</h2>
              <ul>
                <li><a href="historia.html">${t("footer.history")}</a></li>
                <li><a href="vinedos.html">${t("nav.vineyards")}</a></li>
                <li><a href="hospitalidad.html">${t("footer.visits")}</a></li>
                <li><a href="diario.html">${t("nav.journal")}</a></li>
                <li><a href="club.html">${t("footer.club")}</a></li>
              </ul>
            </div>
            <div>
              <h2>${t("footer.shopping")}</h2>
              <ul>
                <li><a href="tienda.html">${t("nav.shop")}</a></li>
                <li><a href="pedido.html">${t("footer.track")}</a></li>
                <li><a href="contacto.html#envios">${t("footer.shipping")}</a></li>
                <li><a href="contacto.html#mappa">${t("map.title")}</a></li>
              </ul>
            </div>
            <div>
              <h2>${t("footer.contact")}</h2>
              <address>
                Località Podere Scopone, 180<br>53024 Montalcino (SI)<br>
                <a href="tel:+390577847144">+39 0577 847144</a><br>
                <a href="mailto:info@winescopone.com">info@winescopone.com</a>
              </address>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${year} Scopone Società Agricola, Montalcino</span>
            <nav class="footer-legal" aria-label="Legal">
              <button type="button" class="linklike" data-cookie-prefs>${t("footer.cookies")}</button>
              <a href="cookie.html">${t("footer.privacy")}</a>
              <a href="creditos.html">${t("footer.credits")}</a>
              <button type="button" class="linklike" data-install hidden>${t("footer.install")}</button>
            </nav>
            <span>${t("footer.proto")} ${t("footer.photoNote")}</span>
          </div>
        </div>
      </footer>
      <aside class="drawer" id="cart" aria-label="${t("cart.title")}" aria-hidden="true" tabindex="-1">
        <div class="drawer__head">
          <h2>${t("cart.title")}</h2>
          <button class="icon-btn" type="button" data-cart-close aria-label="${t("ui.cartClose")}">${icons.close}</button>
        </div>
        <div class="drawer__body" data-cart-lines></div>
        <div class="drawer__foot" data-cart-foot></div>
      </aside>
      <div class="drawer-backdrop" data-cart-close></div>
      <div class="toast" role="status" aria-live="polite" id="toast"></div>`;
  }

  function renderFooter() {
    const slot = document.getElementById("site-footer");
    if (slot) slot.innerHTML = footerHTML();
  }

  /* ---------- Carrito ---------- */
  const Cart = {
    key: "scopone_cart",
    items() { return store.get(this.key, []); },
    save(items) { store.set(this.key, items); updateCartUI(); },
    add(id, qty = 1) {
      const items = this.items();
      const line = items.find((l) => l.id === id);
      if (line) line.qty = Math.min(line.qty + qty, 24); else items.push({ id, qty: Math.min(qty, 24) });
      this.save(items);
    },
    set(id, qty) {
      let items = this.items();
      if (qty <= 0) items = items.filter((l) => l.id !== id);
      else items.forEach((l) => { if (l.id === id) l.qty = Math.min(qty, 24); });
      this.save(items);
    },
    clear() { this.save([]); },
    detailed() { return this.items().map((l) => ({ ...l, product: PRODUCTS.find((p) => p.id === l.id) })).filter((l) => l.product); },
    totals() {
      const lines = this.detailed();
      const count = lines.reduce((s, l) => s + l.qty, 0);
      const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);
      const ship = window.SCOPONE_SHIPPING || { flat: 0, freeFrom: 0 };
      const shipping = subtotal === 0 || subtotal >= ship.freeFrom ? 0 : ship.flat;
      return { count, subtotal, shipping, total: subtotal + shipping };
    }
  };

  function totalsHTML(tt) {
    const ship = window.SCOPONE_SHIPPING;
    return `<div class="totals">
      <div><span>${t("cart.subtotal")}</span><span>${euro(tt.subtotal)}</span></div>
      <div><span>${t("cart.shipping")}</span><span>${tt.shipping === 0 ? t("cart.free") : euro(tt.shipping)}</span></div>
      <div class="grand"><span>${t("cart.total")}</span><span>${euro(tt.total)}</span></div>
      ${tt.subtotal > 0 && tt.subtotal < ship.freeFrom ? `<small class="muted">${t("cart.toFree", { x: euro(ship.freeFrom - tt.subtotal) })}</small>` : ""}
    </div>`;
  }

  const fullName = (p) => `${L(p.name)} ${L(p.vintage)}`;

  function lineHTML(l) {
    const n = fullName(l.product);
    return `<div class="cart-line">
      <div class="cart-line__thumb">${bottleSVG(l.product)}</div>
      <div>
        <h3>${escape(n)}</h3>
        <p>${euro(l.product.price)}, ${l.product.size}</p>
        <div class="qty" role="group" aria-label="${escape(t("cart.qtyOf", { x: n }))}">
          <button type="button" data-qty="${l.id}" data-delta="-1" aria-label="${t("cart.minus")}">−</button>
          <span>${l.qty}</span>
          <button type="button" data-qty="${l.id}" data-delta="1" aria-label="${t("cart.plus")}">+</button>
        </div>
      </div>
      <button type="button" class="remove" data-remove="${l.id}">${t("cart.remove")}</button>
    </div>`;
  }

  function updateCartUI() {
    const tt = Cart.totals();
    document.querySelectorAll("[data-cart-count]").forEach((el) => { el.textContent = tt.count; el.hidden = tt.count === 0; });
    const linesEl = document.querySelector("[data-cart-lines]");
    const footEl = document.querySelector("[data-cart-foot]");
    if (linesEl) {
      const lines = Cart.detailed();
      if (!lines.length) {
        linesEl.innerHTML = `<div class="empty"><p>${t("cart.empty")}</p><p><a class="link-more" href="tienda.html">${t("cart.seeWines")}</a></p></div>`;
        footEl.innerHTML = "";
      } else {
        linesEl.innerHTML = lines.map(lineHTML).join("");
        footEl.innerHTML = totalsHTML(tt) + `<a class="btn" href="checkout.html">${t("cart.checkout")}</a>`;
      }
    }
    document.dispatchEvent(new CustomEvent("cart:change"));
  }

  let lastFocus = null;
  function openCart() {
    const d = document.getElementById("cart");
    lastFocus = document.activeElement;
    setMenu(false);
    d.classList.add("is-open"); d.setAttribute("aria-hidden", "false");
    document.querySelector(".drawer-backdrop").classList.add("is-open");
    document.body.style.overflow = "hidden";
    d.focus();
  }
  function closeCart() {
    const d = document.getElementById("cart");
    if (!d || !d.classList.contains("is-open")) return;
    d.classList.remove("is-open"); d.setAttribute("aria-hidden", "true");
    document.querySelector(".drawer-backdrop").classList.remove("is-open");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg; el.classList.add("is-visible");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  /* ---------- Vinos ---------- */
  function renderWines() {
    document.querySelectorAll("[data-wine-grid]").forEach((grid) => {
      const ids = grid.dataset.wineGrid ? grid.dataset.wineGrid.split(",") : PRODUCTS.map((p) => p.id);
      const buy = grid.dataset.buy !== "false";
      grid.innerHTML = ids.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean).map((p) => `
        <article class="wine-card">
          <a class="wine-card__stage" href="vinos.html#${p.id}" aria-label="${escape(t("cart.sheetOf", { x: fullName(p) }))}">${bottleSVG(p)}</a>
          <div class="wine-card__body">
            <span class="tag">${escape(L(p.denom))}</span>
            <h3>${escape(fullName(p))}</h3>
            <p class="wine-card__meta">${escape(L(p.grape))}, ${p.size}</p>
            <div class="wine-card__foot">
              <span class="price">${euro(p.price)}</span>
              ${buy ? `<button class="btn btn--ghost" type="button" data-add="${p.id}">${t("cart.add")}</button>` : `<a class="link-more" href="vinos.html#${p.id}">${t("cart.sheet")}</a>`}
            </div>
          </div>
        </article>`).join("");
    });

    document.querySelectorAll("[data-wine-details]").forEach((box) => {
      const labels = ["wine.body", "wine.tannin", "wine.acid", "wine.finish"];
      box.innerHTML = PRODUCTS.map((p) => `
        <article class="wine-detail" id="${p.id}">
          <div class="wine-detail__media">
            <div class="wine-card__stage wine-card__stage--360">${bottle360HTML(p)}</div>
            <p class="b360__hint" aria-hidden="true">${t("wine.rotate")}</p>
          </div>
          <div>
            <span class="tag${p.gold ? " tag--gold" : ""}">${escape(L(p.badge) || L(p.denom))}</span>
            <h2>${escape(fullName(p))}</h2>
            <p class="lead">${escape(L(p.desc))}</p>
            <dl class="spec">
              <dt>${t("wine.denom")}</dt><dd>${escape(L(p.denom))}</dd>
              <dt>${t("wine.grape")}</dt><dd>${escape(L(p.grape))}</dd>
              <dt>${t("wine.aging")}</dt><dd>${escape(L(p.aging))}</dd>
              <dt>${t("wine.serve")}</dt><dd>${escape(L(p.serve))}</dd>
              <dt>${t("wine.size")}</dt><dd>${p.size}</dd>
            </dl>
            ${p.profile ? `<div class="profile"><h3>${t("wine.profile")}</h3>
              ${p.profile.map((v, i) => `<div class="profile__row"><span>${t(labels[i])}</span><span class="profile__bar" role="meter" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${v}" aria-label="${t(labels[i])}"><i style="--v:${v / 5}"></i></span></div>`).join("")}
              <small class="muted">${t("wine.profileNote")}</small></div>` : ""}
            ${p.pairs ? `<div class="pairs"><h3>${t("wine.pair")}</h3><ul>${p.pairs.map((k) => {
              const im = (window.SCOPONE_PAIRS[k] || {}).img;
              return `<li>${im ? `<img src="../assets/img/${im}-800.webp" alt="" width="96" height="72" loading="lazy">` : `<span class="pairs__dot" aria-hidden="true"></span>`}<span>${t("pair." + k)}</span></li>`;
            }).join("")}</ul></div>` : ""}
            <div class="buy-row">
              <span class="price${p.gold ? " price--gold" : ""}">${euro(p.price)}</span>
              <div class="field">
                <label class="sr-only" for="q-${p.id}">${t("wine.qty")}</label>
                <input id="q-${p.id}" type="number" min="1" max="24" value="1" data-qty-input inputmode="numeric">
              </div>
              <button class="btn" type="button" data-add="${p.id}">${t("cart.add")}</button>
            </div>
            ${p.story ? `<p style="margin-top:1.25rem"><a class="link-more" href="${p.story}">${t("wine.story")}</a></p>` : ""}
          </div>
        </article>`).join("");
      box.querySelectorAll(".b360").forEach(initBottle360);
    });

    document.querySelectorAll("[data-bottle]").forEach((el) => {
      const p = PRODUCTS.find((x) => x.id === el.dataset.bottle);
      if (p) el.innerHTML = bottleSVG(p);
    });
  }

  /* ---------- Botella giratoria (contraetiqueta con QR) ---------- */
  function qrSVG(id, x, y, size, color) {
    const q = (window.SCOPONE_QR || {})[id];
    if (!q) return "";
    const k = size / q.n;
    return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-1" y="-1" width="${q.n + 2}" height="${q.n + 2}" fill="#fff"/><path d="${q.d}" fill="${color}"/></g>`;
  }

  function bottle360HTML(p) {
    const id = "r" + (++bottleSeq);
    const P = 140; // periodo de la tira: etiqueta (58) + hueco + contraetiqueta (58) + hueco
    const strip = (off) => `<g transform="translate(${off} 0)">
        <rect x="16" y="168" width="58" height="92" rx="1.5" fill="${p.label}"/>
        <rect x="20" y="172" width="50" height="84" fill="none" stroke="${p.ink}" stroke-opacity=".35" stroke-width=".6"/>
        ${p.gold ? `<rect x="18" y="170" width="54" height="88" fill="none" stroke="url(#${id}gold)" stroke-width="1"/>` : ""}
        <rect x="39" y="180" width="12" height="20" rx="6" fill="none" stroke="${p.ink}" stroke-width=".8"/>
        <text x="45" y="195.5" text-anchor="middle" font-family="Great Vibes, cursive" font-size="14" fill="${p.ink}">S</text>
        <text x="45" y="216" text-anchor="middle" font-family="Bodoni Moda, serif" font-size="8.6" font-weight="500" letter-spacing="1.4" fill="${p.ink}">SCOPONE</text>
        <text x="45" y="232" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="5.6" fill="${p.ink}">${escape(L(p.short))}</text>
        <text x="45" y="244" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="5" fill="${p.ink}" opacity=".75">${escape(L(p.vintage))}</text>
        <rect x="86" y="168" width="58" height="92" rx="1.5" fill="${p.label}"/>
        <text x="115" y="182" text-anchor="middle" font-family="Bodoni Moda, serif" font-size="5.4" fill="${p.ink}">${escape(L(p.name))}</text>
        <text x="115" y="190" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="3.6" fill="${p.ink}">${escape(L(p.denom))}, ${escape(L(p.vintage))}</text>
        ${qrSVG(p.id, 102, 196, 26, "#22180F")}
        <text x="115" y="231" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="3.4" fill="${p.ink}">${t("label.scan")}</text>
        <text x="115" y="241" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="3.4" fill="${p.ink}">${t("label.back1")}</text>
        <text x="115" y="247" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="3.4" fill="${p.ink}">${t("label.back2")}</text>
        <text x="115" y="253" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="3.4" fill="${p.ink}">${p.size}</text>
      </g>`;
    return `<div class="b360" tabindex="0" role="img" data-period="${P}" aria-label="${escape(t("wine.rotateAria", { x: fullName(p) }))}" data-vt-bottle="${p.id}">
      <svg viewBox="0 0 90 310" aria-hidden="true">
        <defs>
          <linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#140D08"/><stop offset=".3" stop-color="#3B2A1D"/><stop offset=".45" stop-color="#5A4331"/><stop offset=".62" stop-color="#22170F"/><stop offset="1" stop-color="#0E0905"/></linearGradient>
          <linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="${p.capsule}" stop-opacity=".75"/><stop offset=".4" stop-color="${p.capsule}"/><stop offset="1" stop-color="#140D08"/></linearGradient>
          <linearGradient id="${id}gold" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8C6A2F"/><stop offset=".35" stop-color="#E8CF8A"/><stop offset=".55" stop-color="#B08A3E"/><stop offset="1" stop-color="#F3DFA2"/></linearGradient>
          <linearGradient id="${id}sh" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".18" stop-color="#000" stop-opacity=".15"/><stop offset=".38" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".82" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
          <clipPath id="${id}clip"><rect x="10" y="130" width="70" height="170"/></clipPath>
        </defs>
        <path d="M36 6h18v74c0 18 26 28 26 52v164c0 6-4 10-10 10H20c-6 0-10-4-10-10V132c0-24 26-34 26-52Z" fill="url(#${id}g)"/>
        <path d="M35 4h20v62H35z" fill="${p.gold ? `url(#${id}gold)` : `url(#${id}c)`}"/>
        <g clip-path="url(#${id}clip)"><g class="b360__strip">${strip(-P)}${strip(0)}${strip(P)}</g></g>
        <rect x="10" y="130" width="70" height="170" fill="url(#${id}sh)" pointer-events="none"/>
        <path d="M58 96c6 10 10 20 10 36v150" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none"/>
      </svg></div>`;
  }

  function initBottle360(el) {
    const strip = el.querySelector(".b360__strip");
    const P = +el.dataset.period;
    let angle = 0, startX = 0, startA = 0, dragging = false;
    const set = (a) => {
      angle = ((a % 360) + 360) % 360;
      let x = -(angle / 360) * P;
      strip.setAttribute("transform", `translate(${x.toFixed(2)} 0)`);
    };
    el.addEventListener("pointerdown", (e) => { dragging = true; startX = e.clientX; startA = angle; el.setPointerCapture(e.pointerId); el.classList.add("is-dragging"); });
    el.addEventListener("pointermove", (e) => { if (dragging) set(startA - (e.clientX - startX) * 1.4); });
    const end = () => { dragging = false; el.classList.remove("is-dragging"); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    el.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { set(angle + 20); e.preventDefault(); }
      if (e.key === "ArrowLeft") { set(angle - 20); e.preventDefault(); }
    });
    // pequeño giro de muestra la primera vez que se ve
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now) => {
          const k = Math.min(1, (now - t0) / 1600);
          if (!dragging) set(Math.sin(k * Math.PI) * 40);
          if (k < 1) requestAnimationFrame(step);
        };
        setTimeout(() => requestAnimationFrame(step), 400);
      }, { threshold: .6 });
      io.observe(el);
    }
  }

  /* ---------- La botella vuela al carrito ---------- */
  function flyToCart(sourceEl) {
    const bag = document.querySelector("[data-cart-open]");
    const svg = sourceEl && sourceEl.querySelector("svg");
    if (!bag || !svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return bump();
    const a = svg.getBoundingClientRect(), b = bag.getBoundingClientRect();
    if (!a.width) return bump();
    const ghost = svg.cloneNode(true);
    ghost.classList.add("fly-ghost");
    Object.assign(ghost.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const sc = Math.max(.08, 28 / a.height);
    const anim = ghost.animate([
      { transform: "translate(0,0) rotate(0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * .45}px, ${dy * .45 - 90}px) rotate(-25deg) scale(${(1 + sc) / 2})`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px, ${dy}px) rotate(-70deg) scale(${sc})`, opacity: .2 }
    ], { duration: 900, easing: "cubic-bezier(.45,.05,.3,1)" });
    anim.onfinish = () => { ghost.remove(); bump(); };
    function bump() {
      const btn = document.querySelector("[data-cart-open]");
      btn && btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    }
  }

  /* ---------- Verificación de edad ---------- */
  function ageGate() {
    const existing = document.querySelector(".age-gate");
    if (store.get("scopone_age_ok", false)) return;
    const gate = existing || document.createElement("div");
    gate.className = "age-gate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "age-title");
    gate.innerHTML = `<div class="age-gate__box">
      <div class="emblem3d emblem3d--sm" data-emblem aria-label="${t("ui.emblem")}"></div>
      <h2 id="age-title">${t("age.title")}</h2>
      <p>${t("age.text")}</p>
      <div class="age-gate__actions">
        <button class="btn" type="button" data-age="yes">${t("age.yes")}</button>
        <a class="btn btn--ghost" href="https://www.google.com">${t("age.no")}</a>
      </div>
      ${segHTML()}
    </div>`;
    if (!existing) document.body.appendChild(gate);
    buildEmblem3D(gate.querySelector("[data-emblem]"));
    document.body.style.overflow = "hidden";
    gate.querySelector("[data-age]").focus();
  }

  /* ---------- Menú móvil y cabecera ---------- */
  function updateHeaderSolid() {
    const header = document.getElementById("header");
    if (!header || !document.body.classList.contains("has-hero")) return;
    const open = document.getElementById("nav")?.classList.contains("is-open");
    header.classList.toggle("is-solid", open || window.scrollY > 40);
  }

  function setMenu(open) {
    const nav = document.getElementById("nav");
    const btn = document.querySelector(".menu-toggle");
    if (!nav || !btn) return;
    nav.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open);
    btn.setAttribute("aria-label", open ? t("ui.menuClose") : t("ui.menuOpen"));
    btn.innerHTML = open ? icons.close : icons.menu;
    document.body.style.overflow = open ? "hidden" : "";
    updateHeaderSolid();
  }

  function closeLangMenu() {
    const b = document.querySelector(".lang__btn");
    const m = document.getElementById("lang-menu");
    if (b && m) { b.setAttribute("aria-expanded", "false"); m.hidden = true; }
  }

  /* ---------- Render general ---------- */
  function renderAll(opts = {}) {
    renderHeader(opts);
    renderFooter();
    renderWines();
    applyStatic();
    updateCartUI();
    if (document.querySelector(".age-gate")) ageGate();
  }

  renderAll();
  document.querySelectorAll("main [data-emblem]").forEach(buildEmblem3D);
  ageGate();
  window.addEventListener("scroll", updateHeaderSolid, { passive: true });
  window.matchMedia("(min-width: 1181px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  /* ---------- Eventos (delegados: sobreviven al re-render) ---------- */
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-cart-open],[data-cart-close],[data-add],[data-qty],[data-remove],[data-lang],[data-theme-toggle],.menu-toggle,.lang__btn,[data-age],.nav a");
    if (!el) { closeLangMenu(); return; }

    if (el.matches(".lang__btn")) {
      const m = document.getElementById("lang-menu");
      const open = m.hidden;
      m.hidden = !open; el.setAttribute("aria-expanded", open);
      if (open) m.querySelector('[aria-current="true"]')?.focus();
      return;
    }
    closeLangMenu();

    if (el.matches("[data-lang]")) { try { localStorage.setItem("scopone_lang", el.dataset.lang); } catch (e) { /* */ } return; }
    else if (el.matches("[data-theme-toggle]")) window.ScoponeTheme && window.ScoponeTheme.toggle(el);
    else if (el.matches(".menu-toggle")) setMenu(!document.getElementById("nav").classList.contains("is-open"));
    else if (el.matches(".nav a")) setMenu(false);
    else if (el.matches("[data-age]")) {
      store.set("scopone_age_ok", true);
      document.querySelector(".age-gate").remove();
      document.body.style.overflow = "";
    }
    else if (el.matches("[data-cart-open]")) openCart();
    else if (el.matches("[data-cart-close]")) closeCart();
    else if (el.matches("[data-add]")) {
      const p = PRODUCTS.find((x) => x.id === el.dataset.add);
      const qtyInput = el.closest(".wine-detail, .wine-card")?.querySelector("[data-qty-input]");
      const qty = qtyInput ? Math.max(1, Math.min(24, parseInt(qtyInput.value, 10) || 1)) : 1;
      Cart.add(el.dataset.add, qty);
      const src = el.closest(".wine-card, .wine-detail")?.querySelector(".wine-card__stage") || document.querySelector(`[data-bottle="${el.dataset.add}"]`);
      flyToCart(src);
      toast(t("cart.added", { x: fullName(p) }));
    } else if (el.matches("[data-qty]")) {
      const line = Cart.items().find((l) => l.id === el.dataset.qty);
      if (line) Cart.set(line.id, line.qty + parseInt(el.dataset.delta, 10));
    } else if (el.matches("[data-remove]")) Cart.set(el.dataset.remove, 0);
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    closeCart(); closeLangMenu();
    if (document.getElementById("nav")?.classList.contains("is-open")) setMenu(false);
  });

  document.addEventListener("auth:change", () => {
    document.querySelectorAll("[data-account-link]").forEach((a) => { a.innerHTML = accountInner(); });
  });
  if (page === "account") document.querySelectorAll("[data-account-link]").forEach((a) => a.setAttribute("aria-current", "page"));

  document.addEventListener("theme:change", () => {
    const b = document.querySelector("[data-theme-toggle]");
    if (b) { b.setAttribute("aria-label", themeLabel()); b.title = themeLabel(); }
  });

  /* ---------- Pequeños ayudantes de contenido ---------- */
  document.querySelectorAll("[data-qr]").forEach((el) => {
    const q = (window.SCOPONE_QR || {})[el.dataset.qr];
    if (q) el.innerHTML = `<svg viewBox="-2 -2 ${q.n + 4} ${q.n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${q.n + 4}" height="${q.n + 4}" fill="#fff"/><path d="${q.d}" fill="#22180F"/></svg>`;
  });
  document.querySelectorAll("[data-eur]").forEach((el) => { el.textContent = euro(+el.dataset.eur); });
  document.querySelectorAll("[data-split]").forEach((el) => {
    el.innerHTML = t(el.dataset.split).split("|").map((x) => `<li>${escape(x)}</li>`).join("");
  });

  /* ---------- Portada: fotos que se funden despacio ---------- */
  const show = document.querySelector("[data-slideshow]");
  if (show && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const slides = [...show.querySelectorAll(".hero__slide")];
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      slides[i].classList.remove("is-active");
      i = (i + 1) % slides.length;
      slides[i].classList.add("is-active");
    }, 7000);
  }

  /* ---------- Transición de la botella entre páginas ---------- */
  // Al tocar una botella de la tienda o la portada, esa misma botella "viaja" hasta su ficha.
  document.addEventListener("click", (ev) => {
    const link = ev.target.closest(".wine-card__stage[href]");
    if (!link) return;
    const svg = link.querySelector("svg");
    if (svg) svg.style.viewTransitionName = "bottle-hero";
    try { sessionStorage.setItem("vt-bottle", link.getAttribute("href").split("#")[1] || ""); } catch (e) { /* */ }
  });
  window.addEventListener("pageshow", () => {
    document.querySelectorAll(".wine-card__stage svg").forEach((s) => { s.style.viewTransitionName = ""; });
  });
  (function () {
    let id = "";
    try { id = sessionStorage.getItem("vt-bottle") || ""; sessionStorage.removeItem("vt-bottle"); } catch (e) { /* */ }
    const target = id && document.querySelector(`[data-vt-bottle="${CSS.escape(id)}"] svg`);
    if (!target) return;
    target.style.viewTransitionName = "bottle-hero";
    window.addEventListener("pagereveal", (e) => {
      const done = () => { target.style.viewTransitionName = ""; };
      if (e.viewTransition) e.viewTransition.finished.finally(done); else done();
    }, { once: true });
    setTimeout(() => { target.style.viewTransitionName = ""; }, 2000);
  })();

  /* ---------- App instalable (PWA) ---------- */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => { navigator.serviceWorker.register("../sw.js", { scope: "../" }).catch(() => {}); });
  }
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); installEvt = e;
    document.querySelectorAll("[data-install]").forEach((b) => { b.hidden = false; });
  });
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-install]");
    if (b && installEvt) { installEvt.prompt(); installEvt = null; b.hidden = true; }
  });

  // API para checkout, seguimiento y scripts de página
  window.Scopone = { Cart, bottleSVG, euro, store, toast, totalsHTML, t, L, escape, locale, lang: () => lang, fullName, products: PRODUCTS };
})();
