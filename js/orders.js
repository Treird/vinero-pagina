/* =========================================================
   Pedidos: checkout y seguimiento
   Versión de demostración: los pedidos se guardan en el
   navegador (localStorage). En producción se conectará a un
   backend (pagos, emails y estados reales del envío).
   ========================================================= */
(function () {
  "use strict";
  const { Cart, bottleSVG, euro, store, totalsHTML, t, escape, locale, fullName } = window.Scopone;
  const KEY = "scopone_orders";

  // Estados del pedido. "after" = minutos desde la compra (solo para la demo)
  const STEPS = [
    { key: "st.received", after: 0 },
    { key: "st.preparing", after: 2 },
    { key: "st.shipped", after: 5 },
    { key: "st.delivered", after: 10 }
  ];

  const orders = () => store.get(KEY, []);
  const fmtDate = (iso) => new Date(iso).toLocaleString(locale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  function newCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let c = "SCP-";
    for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
    return c;
  }

  function statusIndex(order) {
    const mins = (Date.now() - new Date(order.createdAt).getTime()) / 60000;
    let idx = 0;
    STEPS.forEach((s, i) => { if (mins >= s.after) idx = i; });
    return idx;
  }

  /* ---------- Checkout ---------- */
  const form = document.getElementById("checkout-form");
  if (form) {
    const summary = document.getElementById("summary");
    const submit = form.querySelector("[type=submit]");
    const renderSummary = () => {
      const lines = Cart.detailed();
      if (!lines.length) {
        summary.innerHTML = `<h2>${t("co.yourOrder")}</h2><p class="muted">${t("co.empty")}</p><a class="btn btn--ghost" href="tienda.html">${t("co.goShop")}</a>`;
        submit.disabled = true;
        return;
      }
      submit.disabled = false;
      summary.innerHTML = `<h2>${t("co.yourOrder")}</h2>` +
        lines.map((l) => `<div class="cart-line">
          <div class="cart-line__thumb">${bottleSVG(l.product)}</div>
          <div><h3>${escape(fullName(l.product))}</h3><p>${l.qty} × ${euro(l.product.price)}</p></div>
          <strong>${euro(l.qty * l.product.price)}</strong></div>`).join("") +
        `<div style="margin-top:1.25rem">${totalsHTML(Cart.totals())}</div>`;
    };
    renderSummary();
    document.addEventListener("cart:change", renderSummary);
    document.addEventListener("lang:change", renderSummary);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      form.querySelectorAll(".field-error").forEach((e) => e.remove());
      let ok = true;
      form.querySelectorAll("[required]").forEach((input) => {
        const bad = input.type === "checkbox" ? !input.checked : !input.value.trim() || (input.type === "email" && !/^\S+@\S+\.\S+$/.test(input.value));
        input.setAttribute("aria-invalid", bad);
        if (bad) {
          ok = false;
          const msg = document.createElement("span");
          msg.className = "field-error";
          msg.textContent = input.type === "email" ? t("err.email") : input.type === "checkbox" ? t("err.age") : t("err.required");
          (input.closest(".field, .check") || input).appendChild(msg);
        }
      });
      if (!ok) { form.querySelector("[aria-invalid=true]").focus(); return; }

      const data = Object.fromEntries(new FormData(form));
      const sel = form.country;
      const order = {
        code: newCode(),
        createdAt: new Date().toISOString(),
        customer: { name: data.name, email: data.email.trim().toLowerCase(), phone: data.phone },
        address: { street: data.street, city: data.city, zip: data.zip, country: sel.options[sel.selectedIndex].text },
        notes: data.notes || "",
        items: Cart.detailed().map((l) => ({ id: l.id, name: fullName(l.product), qty: l.qty, price: l.product.price })),
        totals: Cart.totals()
      };
      const all = orders(); all.unshift(order); store.set(KEY, all);
      Cart.clear();
      window.location.href = `pedido.html?codigo=${encodeURIComponent(order.code)}&nuevo=1`;
    });
  }

  /* ---------- Seguimiento ---------- */
  const trackForm = document.getElementById("track-form");
  if (trackForm) {
    const out = document.getElementById("track-result");
    const mine = document.getElementById("my-orders");
    let shown = null; // { order, isNew } o { missing: code }

    const renderOrder = (order, isNew) => {
      shown = { order, isNew };
      const idx = statusIndex(order);
      const bottles = order.items.reduce((s, i) => s + i.qty, 0);
      const a = order.address;
      out.innerHTML = `
        ${isNew ? `<div class="notice" style="margin-top:2rem"><p>${t("tr.thanks", { code: escape(order.code), email: escape(order.customer.email) })}</p></div>` : ""}
        <article class="order-card" aria-live="polite">
          <div class="order-card__head">
            <h2>${escape(order.code)}</h2>
            <span class="status-pill">${t(STEPS[idx].key)}</span>
          </div>
          <p class="muted" style="margin:.4rem 0 0">${t("tr.placed", { date: fmtDate(order.createdAt), n: bottles, total: euro(order.totals.total) })}</p>
          <ol class="timeline">
            ${STEPS.map((s, i) => `<li class="${i <= idx ? "is-done" : ""} ${i === idx ? "is-current" : ""}">
              <strong>${t(s.key)}</strong><small>${t(s.key + ".h")}</small></li>`).join("")}
          </ol>
          <details>
            <summary>${t("tr.details")}</summary>
            <ul>${order.items.map((i) => `<li>${i.qty} × ${escape(i.name)}: ${euro(i.qty * i.price)}</li>`).join("")}</ul>
            <p class="muted">${t("tr.shipTo", { addr: escape(`${a.street}, ${a.zip} ${a.city}, ${a.country}`) })}</p>
          </details>
        </article>`;
    };
    const renderMissing = (code) => {
      shown = { missing: code };
      out.innerHTML = `<div class="notice" style="margin-top:2rem"><p>${t("tr.notFound", { code: code ? `<strong>${escape(code.toUpperCase())}</strong>` : t("tr.indicated") })}</p></div>`;
    };

    const find = (code, email) => orders().find((o) => o.code === code.trim().toUpperCase() && (!email || o.customer.email === email.trim().toLowerCase()));

    trackForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const code = trackForm.code.value, email = trackForm.email.value;
      const order = code.trim() && find(code, email);
      if (order) renderOrder(order, false); else renderMissing(code.trim());
    });

    const params = new URLSearchParams(location.search);
    if (params.get("codigo")) {
      const o = find(params.get("codigo"));
      if (o) { trackForm.code.value = o.code; trackForm.email.value = o.customer.email; renderOrder(o, params.get("nuevo") === "1"); }
    }

    const renderMine = () => {
      const list = orders();
      if (!list.length || !mine) return;
      mine.hidden = false;
      mine.querySelector("ul").innerHTML = list.map((o) =>
        `<li><button type="button" data-code="${escape(o.code)}"><span>${escape(o.code)}</span><span class="muted">${fmtDate(o.createdAt)}, ${euro(o.totals.total)}</span></button></li>`).join("");
    };
    renderMine();
    mine && mine.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-code]"); if (!b) return;
      const o = find(b.dataset.code);
      trackForm.code.value = o.code; trackForm.email.value = o.customer.email;
      renderOrder(o, false);
      out.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    document.addEventListener("lang:change", () => {
      renderMine();
      if (shown && shown.order) renderOrder(shown.order, shown.isNew);
      else if (shown) renderMissing(shown.missing);
    });
  }
})();
