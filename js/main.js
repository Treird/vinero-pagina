/* =========================================================
   SCOPONE · Montalcino — script común a todas las páginas
   - cabecera y pie compartidos
   - emblema 3D y botellas dibujadas en SVG
   - carrito (localStorage) y panel lateral
   - verificación de edad
   ========================================================= */
(function () {
  "use strict";

  const PRODUCTS = window.SCOPONE_PRODUCTS || [];
  const page = document.body.dataset.page || "";
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* almacenamiento no disponible */ }
    }
  };

  const euro = (n) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);

  /* ---------- Emblema ---------- */
  // Versión plana (cabecera, pie): óvalo vertical con la S caligráfica
  function emblemFlat(color) {
    const c = color || "currentColor";
    return `<svg viewBox="0 0 60 100" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="56" height="96" rx="28" fill="none" stroke="${c}" stroke-width="2.2"/>
      <text x="30" y="64" text-anchor="middle" font-family="Great Vibes, cursive" font-size="58" fill="${c}">S</text>
    </svg>`;
  }

  // Versión 3D: capas apiladas para el canto + cara frontal con brillo que sigue al puntero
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
    el.setAttribute("aria-label", el.getAttribute("aria-label") || "Emblema de Scopone");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    // Inclinación al mover el puntero (la zona de seguimiento es la sección que lo contiene)
    const zone = el.closest("section, header, .age-gate__box") || el;
    const max = 22;
    zone.addEventListener("pointermove", (ev) => {
      const r = el.getBoundingClientRect();
      const dx = (ev.clientX - (r.left + r.width / 2)) / (zone.clientWidth / 2);
      const dy = (ev.clientY - (r.top + r.height / 2)) / (zone.clientHeight / 2);
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      el.classList.add("is-tracking");
      el.style.setProperty("--ry", (clamp(dx) * max).toFixed(2) + "deg");
      el.style.setProperty("--rx", (clamp(-dy) * max * .7).toFixed(2) + "deg");
      el.style.setProperty("--mx", (50 - clamp(dx) * 35).toFixed(1) + "%");
      el.style.setProperty("--my", (30 - clamp(dy) * 25).toFixed(1) + "%");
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
    return `<svg viewBox="0 0 90 310" role="img" aria-label="Botella de ${p.name} ${p.vintage}">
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
      <text x="45.4" y="195" text-anchor="middle" font-family="Great Vibes, cursive" font-size="15" fill="${p.ink}">S</text>
      <text x="45" y="216" text-anchor="middle" font-family="Marcellus, serif" font-size="8.4" letter-spacing="1.6" fill="${p.ink}">SCOPONE</text>
      <text x="45" y="232" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="5.6" fill="${p.ink}">${p.short}</text>
      <text x="45" y="244" text-anchor="middle" font-family="Hanken Grotesk, sans-serif" font-size="5" fill="${p.ink}" opacity=".75">${p.vintage}</text>
      <path d="M58 96c6 10 10 20 10 36v150" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none"/>
    </svg>`;
  }

  /* ---------- Cabecera y pie ---------- */
  const NAV = [
    ["index.html", "Inicio", "home"],
    ["historia.html", "Historia", "historia"],
    ["vinedos.html", "Viñedos y bodega", "vinedos"],
    ["vinos.html", "Vinos", "vinos"],
    ["hospitalidad.html", "Visitas", "hospitalidad"],
    ["diario.html", "Diario", "diario"],
    ["tienda.html", "Tienda", "tienda"],
    ["contacto.html", "Contacto", "contacto"]
  ];

  const icons = {
    bag: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>`,
    ig: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>`,
    fb: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z"/></svg>`,
    li: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 9h3v11H5zM6.5 4a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4ZM10 9h2.9v1.5c.4-.8 1.4-1.7 3-1.7 3.1 0 3.6 2 3.6 4.7V20h-3v-5.7c0-1.4 0-3.1-1.9-3.1s-2.2 1.5-2.2 3V20H10z"/></svg>`
  };

  function renderHeader() {
    const slot = document.getElementById("site-header");
    if (!slot) return;
    const links = NAV.map(([href, label, key]) =>
      `<a href="${href}"${key === page ? ' aria-current="page"' : ""}>${label}</a>`).join("");
    slot.outerHTML = `
      <a class="skip-link" href="#main">Saltar al contenido</a>
      <header class="site-header" id="header">
        <div class="wrap">
          <a class="brand" href="index.html" aria-label="Scopone Montalcino, inicio">
            ${emblemFlat()}
            <span><span class="brand__name">SCOPONE</span><span class="brand__place">Montalcino</span></span>
          </a>
          <nav class="nav" id="nav" aria-label="Principal">${links}</nav>
          <div class="header-actions">
            <button class="icon-btn" type="button" data-cart-open aria-label="Abrir carrito">
              ${icons.bag}<span class="cart-count" data-cart-count hidden>0</span>
            </button>
            <button class="icon-btn menu-toggle" type="button" aria-controls="nav" aria-expanded="false" aria-label="Abrir menú">${icons.menu}</button>
          </div>
        </div>
      </header>`;
  }

  function renderFooter() {
    const slot = document.getElementById("site-footer");
    if (!slot) return;
    const year = new Date().getFullYear();
    slot.outerHTML = `
      <footer class="site-footer">
        <div class="wrap">
          <div class="footer-top">
            <div>
              <div class="footer-brand">
                <span style="width:34px;height:56px;color:#EADFD2">${emblemFlat()}</span>
                <span><span class="brand__name">SCOPONE</span><span class="brand__place" style="color:#A99A8B">Montalcino</span></span>
              </div>
              <p style="margin-top:1.25rem;max-width:32ch">Entre Montalcino y Sant’Antimo, a unos 500 metros, en el Val d’Orcia.</p>
              <div class="social">
                <a href="#" aria-label="Instagram">${icons.ig}</a>
                <a href="#" aria-label="Facebook">${icons.fb}</a>
                <a href="#" aria-label="LinkedIn">${icons.li}</a>
              </div>
            </div>
            <div>
              <h2>La finca</h2>
              <ul>
                <li><a href="historia.html">Historia y equipo</a></li>
                <li><a href="vinedos.html">Viñedos y bodega</a></li>
                <li><a href="hospitalidad.html">Visitas y catas</a></li>
                <li><a href="diario.html">Diario</a></li>
              </ul>
            </div>
            <div>
              <h2>Compras</h2>
              <ul>
                <li><a href="tienda.html">Tienda</a></li>
                <li><a href="pedido.html">Seguir mi pedido</a></li>
                <li><a href="contacto.html#envios">Envíos</a></li>
              </ul>
            </div>
            <div>
              <h2>Contacto</h2>
              <address>
                Località Podere Scopone, 180<br>53024 Montalcino (SI)<br>
                <a href="tel:+390577847144">+39 0577 847144</a><br>
                <a href="mailto:info@winescopone.com">info@winescopone.com</a>
              </address>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${year} Scopone, Montalcino</span>
            <span>Prototipo de diseño por HUEZCORP. Bebe con moderación.</span>
          </div>
        </div>
      </footer>
      <aside class="drawer" id="cart" aria-label="Carrito" aria-hidden="true" tabindex="-1">
        <div class="drawer__head">
          <h2>Tu carrito</h2>
          <button class="icon-btn" type="button" data-cart-close aria-label="Cerrar carrito">${icons.close}</button>
        </div>
        <div class="drawer__body" data-cart-lines></div>
        <div class="drawer__foot" data-cart-foot></div>
      </aside>
      <div class="drawer-backdrop" data-cart-close></div>
      <div class="toast" role="status" aria-live="polite" id="toast"></div>`;
  }

  /* ---------- Carrito ---------- */
  const Cart = {
    key: "scopone_cart",
    items() { return store.get(this.key, []); },
    save(items) { store.set(this.key, items); updateCartUI(); },
    add(id, qty = 1) {
      const items = this.items();
      const line = items.find((l) => l.id === id);
      if (line) line.qty = Math.min(line.qty + qty, 24); else items.push({ id, qty });
      this.save(items);
    },
    set(id, qty) {
      let items = this.items();
      if (qty <= 0) items = items.filter((l) => l.id !== id);
      else items.forEach((l) => { if (l.id === id) l.qty = Math.min(qty, 24); });
      this.save(items);
    },
    clear() { this.save([]); },
    detailed() {
      return this.items().map((l) => ({ ...l, product: PRODUCTS.find((p) => p.id === l.id) })).filter((l) => l.product);
    },
    totals() {
      const lines = this.detailed();
      const count = lines.reduce((s, l) => s + l.qty, 0);
      const subtotal = lines.reduce((s, l) => s + l.qty * l.product.price, 0);
      const ship = window.SCOPONE_SHIPPING || { flat: 0, freeFrom: 0 };
      const shipping = subtotal === 0 || subtotal >= ship.freeFrom ? 0 : ship.flat;
      return { count, subtotal, shipping, total: subtotal + shipping };
    }
  };

  function totalsHTML(t) {
    const ship = window.SCOPONE_SHIPPING;
    return `<div class="totals">
      <div><span>Subtotal</span><span>${euro(t.subtotal)}</span></div>
      <div><span>Envío</span><span>${t.shipping === 0 ? "Gratis" : euro(t.shipping)}</span></div>
      <div class="grand"><span>Total</span><span>${euro(t.total)}</span></div>
      ${t.subtotal > 0 && t.subtotal < ship.freeFrom ? `<small class="muted">Te faltan ${euro(ship.freeFrom - t.subtotal)} para el envío gratis.</small>` : ""}
    </div>`;
  }

  function lineHTML(l) {
    return `<div class="cart-line">
      <div class="cart-line__thumb">${bottleSVG(l.product)}</div>
      <div>
        <h3>${l.product.name} ${l.product.vintage}</h3>
        <p>${euro(l.product.price)}, ${l.product.size}</p>
        <div class="qty" role="group" aria-label="Cantidad de ${l.product.name}">
          <button type="button" data-qty="${l.id}" data-delta="-1" aria-label="Quitar una">−</button>
          <span>${l.qty}</span>
          <button type="button" data-qty="${l.id}" data-delta="1" aria-label="Añadir una">+</button>
        </div>
      </div>
      <button type="button" class="remove" data-remove="${l.id}">Quitar</button>
    </div>`;
  }

  function updateCartUI() {
    const t = Cart.totals();
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = t.count; el.hidden = t.count === 0;
    });
    const linesEl = document.querySelector("[data-cart-lines]");
    const footEl = document.querySelector("[data-cart-foot]");
    if (!linesEl) return;
    const lines = Cart.detailed();
    if (!lines.length) {
      linesEl.innerHTML = `<div class="empty"><p>Tu carrito está vacío.</p><p><a class="link-more" href="tienda.html">Ver los vinos</a></p></div>`;
      footEl.innerHTML = "";
    } else {
      linesEl.innerHTML = lines.map(lineHTML).join("");
      footEl.innerHTML = totalsHTML(t) + `<a class="btn" href="checkout.html">Finalizar compra</a>`;
    }
    document.dispatchEvent(new CustomEvent("cart:change"));
  }

  let lastFocus = null;
  function openCart() {
    const d = document.getElementById("cart");
    lastFocus = document.activeElement;
    d.classList.add("is-open"); d.setAttribute("aria-hidden", "false");
    d.nextElementSibling.classList.add("is-open");
    d.focus();
  }
  function closeCart() {
    const d = document.getElementById("cart");
    d.classList.remove("is-open"); d.setAttribute("aria-hidden", "true");
    d.nextElementSibling.classList.remove("is-open");
    if (lastFocus) lastFocus.focus();
  }

  function toast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg; t.classList.add("is-visible");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove("is-visible"), 2600);
  }

  /* ---------- Verificación de edad ---------- */
  function ageGate() {
    if (store.get("scopone_age_ok", false)) return;
    const gate = document.createElement("div");
    gate.className = "age-gate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "age-title");
    gate.innerHTML = `<div class="age-gate__box">
      <div class="emblem3d emblem3d--sm" data-emblem></div>
      <h2 id="age-title">Bienvenido a Scopone</h2>
      <p>Para entrar debes tener la edad legal para consumir alcohol en tu país.</p>
      <div class="age-gate__actions">
        <button class="btn" type="button" data-age="yes">Tengo 18 años o más</button>
        <a class="btn btn--ghost" href="https://www.google.com">Salir</a>
      </div></div>`;
    document.body.appendChild(gate);
    buildEmblem3D(gate.querySelector("[data-emblem]"));
    document.body.style.overflow = "hidden";
    const yes = gate.querySelector("[data-age]");
    yes.focus();
    yes.addEventListener("click", () => {
      store.set("scopone_age_ok", true);
      gate.remove();
      document.body.style.overflow = "";
    });
  }

  /* ---------- Arranque ---------- */
  renderHeader();
  renderFooter();
  document.querySelectorAll("[data-emblem]").forEach(buildEmblem3D);
  document.querySelectorAll("[data-bottle]").forEach((el) => {
    const p = PRODUCTS.find((x) => x.id === el.dataset.bottle);
    if (p) el.innerHTML = bottleSVG(p);
  });
  // Tarjetas de vino: <div data-wine-grid="id1,id2"> (vacío = todos)
  document.querySelectorAll("[data-wine-grid]").forEach((grid) => {
    const ids = grid.dataset.wineGrid ? grid.dataset.wineGrid.split(",") : PRODUCTS.map((p) => p.id);
    const buy = grid.dataset.buy !== "false";
    grid.innerHTML = ids.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean).map((p) => `
      <article class="wine-card">
        <a class="wine-card__stage" href="vinos.html#${p.id}" aria-label="Ficha de ${p.name} ${p.vintage}">${bottleSVG(p)}</a>
        <div class="wine-card__body">
          <span class="tag">${p.denom}</span>
          <h3 style="margin-top:.6rem">${p.name} ${p.vintage}</h3>
          <p class="wine-card__meta">${p.grape}, ${p.size}</p>
          <div class="wine-card__foot">
            <span class="price">${euro(p.price)}</span>
            ${buy ? `<button class="btn btn--ghost" type="button" data-add="${p.id}">Añadir al carrito</button>` : `<a class="link-more" href="vinos.html#${p.id}">Ver ficha</a>`}
          </div>
        </div>
      </article>`).join("");
  });

  // Fichas completas: <div data-wine-details>
  document.querySelectorAll("[data-wine-details]").forEach((box) => {
    box.innerHTML = PRODUCTS.map((p) => `
      <article class="wine-detail" id="${p.id}">
        <div class="wine-card__stage">${bottleSVG(p)}</div>
        <div>
          <span class="tag">${p.badge || p.denom}</span>
          <h2 style="margin-top:.8rem">${p.name} ${p.vintage}</h2>
          <p class="lead">${p.desc}</p>
          <dl class="spec">
            <dt>Denominación</dt><dd>${p.denom}</dd>
            <dt>Uva</dt><dd>${p.grape}</dd>
            <dt>Crianza</dt><dd>${p.aging}</dd>
            <dt>Servicio</dt><dd>${p.serve}</dd>
            <dt>Formato</dt><dd>${p.size}</dd>
          </dl>
          <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap">
            <span class="price" style="font-size:var(--s2)">${euro(p.price)}</span>
            <div class="field" style="width:90px">
              <label class="sr-only" for="q-${p.id}">Cantidad</label>
              <input id="q-${p.id}" type="number" min="1" max="24" value="1" data-qty-input inputmode="numeric">
            </div>
            <button class="btn" type="button" data-add="${p.id}">Añadir al carrito</button>
          </div>
        </div>
      </article>`).join("");
  });

  updateCartUI();
  ageGate();

  // Cabecera sólida al hacer scroll sobre el hero
  const header = document.getElementById("header");
  if (document.body.classList.contains("has-hero")) {
    const onScroll = () => header.classList.toggle("is-solid", window.scrollY > 40);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  }

  // Menú móvil
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("nav");
  toggle && toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
    toggle.innerHTML = open ? icons.close : icons.menu;
    header.classList.toggle("is-solid", open || window.scrollY > 40);
    document.body.style.overflow = open ? "hidden" : "";
  });

  // Delegación de eventos del carrito
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-cart-open],[data-cart-close],[data-add],[data-qty],[data-remove]");
    if (!t) return;
    if (t.matches("[data-cart-open]")) openCart();
    else if (t.matches("[data-cart-close]")) closeCart();
    else if (t.matches("[data-add]")) {
      const p = PRODUCTS.find((x) => x.id === t.dataset.add);
      const qtyInput = t.closest("form, .wine-detail, .wine-card")?.querySelector("[data-qty-input]");
      const qty = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 1) : 1;
      Cart.add(t.dataset.add, qty);
      toast(`${p.name} ${p.vintage} añadido al carrito`);
    } else if (t.matches("[data-qty]")) {
      const line = Cart.items().find((l) => l.id === t.dataset.qty);
      if (line) Cart.set(line.id, line.qty + parseInt(t.dataset.delta, 10));
    } else if (t.matches("[data-remove]")) Cart.set(t.dataset.remove, 0);
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && document.getElementById("cart")?.classList.contains("is-open")) closeCart();
  });

  // API para las páginas de tienda, checkout y seguimiento
  window.Scopone = { Cart, bottleSVG, euro, store, toast, totalsHTML, products: PRODUCTS };
})();
