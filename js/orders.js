/* =========================================================
   Pedidos: checkout y seguimiento
   Versión de demostración: los pedidos se guardan en el
   navegador (localStorage). En producción se conectará a un
   backend (pagos, emails y estados reales del envío).
   ========================================================= */
(function () {
  "use strict";
  const { Cart, bottleSVG, euro, store, totalsHTML } = window.Scopone;
  const KEY = "scopone_orders";

  // Estados del pedido. "after" = minutos desde la compra (solo para la demo)
  const STEPS = [
    { key: "recibido",   label: "Pedido recibido",        hint: "Hemos recibido tu pedido y el pago.", after: 0 },
    { key: "preparando", label: "En preparación",          hint: "Embalamos las botellas en la bodega.", after: 2 },
    { key: "enviado",    label: "Enviado",                 hint: "Tu caja está en camino con el transportista.", after: 5 },
    { key: "entregado",  label: "Entregado",               hint: "¡Disfrútalo! Sirve el Brunello a 16–18 °C.", after: 10 }
  ];

  const orders = () => store.get(KEY, []);
  const fmtDate = (iso) => new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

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
    const renderSummary = () => {
      const lines = Cart.detailed();
      if (!lines.length) {
        summary.innerHTML = `<h2>Tu pedido</h2><p class="muted">No hay productos en el carrito.</p><a class="btn btn--ghost" href="tienda.html">Ir a la tienda</a>`;
        form.querySelector("[type=submit]").disabled = true;
        return;
      }
      form.querySelector("[type=submit]").disabled = false;
      summary.innerHTML = `<h2>Tu pedido</h2>` +
        lines.map((l) => `<div class="cart-line" style="grid-template-columns:48px 1fr auto">
          <div class="cart-line__thumb" style="height:64px">${bottleSVG(l.product)}</div>
          <div><h3>${l.product.name} ${l.product.vintage}</h3><p>${l.qty} × ${euro(l.product.price)}</p></div>
          <strong>${euro(l.qty * l.product.price)}</strong></div>`).join("") +
        `<div style="margin-top:1.25rem">${totalsHTML(Cart.totals())}</div>`;
    };
    renderSummary();
    document.addEventListener("cart:change", renderSummary);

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
          msg.textContent = input.type === "email" ? "Escribe un email válido, por ejemplo nombre@correo.com." : input.type === "checkbox" ? "Debes confirmar la edad para comprar vino." : "Completa este campo.";
          (input.closest(".field, .check") || input).appendChild(msg);
        }
      });
      if (!ok) { form.querySelector("[aria-invalid=true]").focus(); return; }

      const data = Object.fromEntries(new FormData(form));
      const order = {
        code: newCode(),
        createdAt: new Date().toISOString(),
        customer: { name: data.name, email: data.email.trim().toLowerCase(), phone: data.phone },
        address: { street: data.street, city: data.city, zip: data.zip, country: data.country },
        notes: data.notes || "",
        items: Cart.detailed().map((l) => ({ id: l.id, name: `${l.product.name} ${l.product.vintage}`, qty: l.qty, price: l.product.price })),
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

    const renderOrder = (order, isNew) => {
      const idx = statusIndex(order);
      out.innerHTML = `
        ${isNew ? `<div class="notice" style="margin-top:2rem"><p><strong>Gracias por tu compra.</strong> Guarda tu código de pedido: <strong>${order.code}</strong>. Te hemos enviado la confirmación a ${order.customer.email}.</p></div>` : ""}
        <article class="order-card" aria-live="polite">
          <div class="order-card__head">
            <h2>${order.code}</h2>
            <span class="status-pill">${STEPS[idx].label}</span>
          </div>
          <p class="muted" style="margin:.4rem 0 0">Realizado el ${fmtDate(order.createdAt)}. ${order.items.reduce((s, i) => s + i.qty, 0)} botellas, ${euro(order.totals.total)}</p>
          <ol class="timeline">
            ${STEPS.map((s, i) => `<li class="${i <= idx ? "is-done" : ""} ${i === idx ? "is-current" : ""}">
              <strong>${s.label}</strong><small>${s.hint}</small></li>`).join("")}
          </ol>
          <details>
            <summary>Ver detalle del pedido</summary>
            <ul>${order.items.map((i) => `<li>${i.qty} × ${i.name} — ${euro(i.qty * i.price)}</li>`).join("")}</ul>
            <p class="muted">Envío a: ${order.address.street}, ${order.address.zip} ${order.address.city}, ${order.address.country}</p>
          </details>
        </article>`;
    };

    const find = (code, email) => orders().find((o) => o.code === code.trim().toUpperCase() && (!email || o.customer.email === email.trim().toLowerCase()));

    trackForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const code = trackForm.code.value, email = trackForm.email.value;
      const order = find(code, email);
      if (order) renderOrder(order, false);
      else out.innerHTML = `<div class="notice" style="margin-top:2rem"><p>No encontramos un pedido con el código ${code ? `<strong>${code.toUpperCase()}</strong>` : "indicado"} y ese email. Revisa el código en tu email de confirmación (empieza por SCP-) o escríbenos a <a href="mailto:info@winescopone.com">info@winescopone.com</a>.</p></div>`;
    });

    // Pedido recién creado desde el checkout
    const params = new URLSearchParams(location.search);
    if (params.get("codigo")) {
      const o = find(params.get("codigo"));
      if (o) { trackForm.code.value = o.code; trackForm.email.value = o.customer.email; renderOrder(o, params.get("nuevo") === "1"); }
    }

    // Pedidos hechos en este navegador
    const list = orders();
    if (list.length && mine) {
      mine.hidden = false;
      mine.querySelector("ul").innerHTML = list.map((o) =>
        `<li><button type="button" data-code="${o.code}"><span>${o.code}</span><span class="muted">${fmtDate(o.createdAt)}, ${euro(o.totals.total)}</span></button></li>`).join("");
      mine.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-code]"); if (!b) return;
        const o = find(b.dataset.code);
        trackForm.code.value = o.code; trackForm.email.value = o.customer.email;
        renderOrder(o, false);
        out.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }
})();
