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

  // Pago con Stripe: pide a la Edge Function la página de pago y redirige
  async function goPay(code) {
    const A = window.ScoponeAuth;
    const { data, error } = await A.client.functions.invoke("create-checkout", { body: { code, lang: window.Scopone.lang() } });
    if (error || !data || !data.url) throw error || new Error("no url");
    window.Scopone.toast(t("pay.redirect"));
    location.href = data.url;
  }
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

    // Con sesión: datos de envío del perfil y pedido guardado en la cuenta
    const note = form.querySelector("[data-auth-note]");
    const A = window.ScoponeAuth;
    let authState = null;
    if (A) A.ready.then((st) => {
      authState = st;
      if (A.payments === "stripe") {
        form.querySelector("[data-pay-note]").hidden = false;
        form.querySelector("[data-proto-note]").hidden = true;
        if (st.session) submit.textContent = t("co.submitPay");
      }
      if (st.session) {
        const p = st.profile || {};
        const set = (n, v) => { if (v && form[n] && !form[n].value) form[n].value = v; };
        set("name", p.full_name || A.displayName(st.user, p)); set("email", st.user.email); set("phone", p.phone);
        set("street", p.street); set("city", p.city); set("zip", p.zip);
        note.innerHTML = `<p>${t("ac.loggedAs", { x: escape(st.user.email) })}</p>`;
        if (!p.age_confirmed_at) note.innerHTML += `<p><a href="account.html">${t("ac.needAge")}</a></p>`;
      } else note.innerHTML = `<p>${t("ac.loginToSave")}</p>`;
      note.hidden = false;
    });
    document.addEventListener("lang:change", renderSummary);

    form.addEventListener("submit", async (ev) => {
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
      if (authState && authState.session) {
        submit.disabled = true;
        const ship = { name: data.name, phone: data.phone, street: data.street, city: data.city, zip: data.zip, country: sel.options[sel.selectedIndex].text, notes: data.notes };
        const items = Cart.detailed().map((l) => ({ id: l.id, qty: l.qty }));
        const { data: res, error } = await window.ScoponeAuth.client.rpc("place_order", { p_items: items, p_ship: ship });
        submit.disabled = false;
        if (error) {
          note.innerHTML = `<p>${/age/i.test(error.message || "") ? `<a href="account.html">${t("ac.needAge")}</a>` : t("ac.err.generic")}</p>`;
          note.hidden = false; note.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        Cart.clear();
        if (window.ScoponeAuth.payments === "stripe") {
          try { await goPay(res[0].code); return; }
          catch (e) { window.location.href = `pedido.html?codigo=${encodeURIComponent(res[0].code)}&nuevo=1&payerr=1`; return; }
        }
        window.location.href = `pedido.html?codigo=${encodeURIComponent(res[0].code)}&nuevo=1`;
        return;
      }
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
      const idx = order.cloud ? order.statusIdx : statusIndex(order);
      const bottles = order.items.reduce((s, i) => s + i.qty, 0);
      const a = order.address;
      out.innerHTML = `
        ${isNew ? `<div class="notice" style="margin-top:2rem"><p>${t("tr.thanks", { code: escape(order.code), email: escape(order.customer.email) })}</p></div>` : ""}
        <article class="order-card" aria-live="polite">
          <div class="order-card__head">
            <h2>${escape(order.code)}</h2>
            <span class="btn-row" style="gap:.5rem">${order.cloud ? `<span class="pill pill--pay-${escape(order.payment)}">${t("pay." + order.payment)}</span>` : ""}<span class="status-pill">${order.cancelled ? t("ac.st.cancelled") : t(STEPS[idx].key)}</span></span>
          </div>
          ${order.cloud && order.payment === "unpaid" && !order.cancelled && window.ScoponeAuth && window.ScoponeAuth.payments === "stripe" ? `<p style="margin-top:1rem"><button class="btn btn--gold" type="button" data-pay="${escape(order.code)}">${t("pay.now")}</button></p>` : ""}
          ${order.tracking ? `<p><a class="link-more" href="${escape(order.tracking)}" target="_blank" rel="noopener">${t("bo.tracking")}</a></p>` : ""}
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

    // pedidos de la cuenta (base de datos) convertidos al mismo formato que los de demo
    let cloud = [];
    const STATUS_IDX = { received: 0, preparing: 1, shipped: 2, delivered: 3 };
    const fromDb = (o, email) => ({
      code: o.code, createdAt: o.created_at, cloud: true, statusIdx: STATUS_IDX[o.status] ?? 0, payment: o.payment_status, cancelled: o.status === "cancelled", tracking: o.tracking_url,
      customer: { email }, address: { street: o.ship_street || "", zip: o.ship_zip || "", city: o.ship_city || "", country: o.ship_country || "" },
      items: o.items, totals: { total: +o.total }
    });
    const find = (code, email) => cloud.find((o) => o.code === code.trim().toUpperCase()) ||
      orders().find((o) => o.code === code.trim().toUpperCase() && (!email || o.customer.email === email.trim().toLowerCase()));

    trackForm.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const code = trackForm.code.value, email = trackForm.email.value;
      const order = code.trim() && find(code, email);
      if (order) renderOrder(order, false); else renderMissing(code.trim());
    });

    const params = new URLSearchParams(location.search);
    const flash = params.get("pagato") ? t("pay.thanks") : params.get("annullato") ? t("pay.cancelled") : params.get("payerr") ? t("pay.error") : "";
    if (flash) out.insertAdjacentHTML("beforebegin", `<div class="notice notice--ok" style="margin-top:2rem"><p>${flash}</p></div>`);
    out.addEventListener("click", async (ev) => {
      const b = ev.target.closest("[data-pay]"); if (!b) return;
      b.disabled = true;
      try { await goPay(b.dataset.pay); } catch (e) { b.disabled = false; window.Scopone.toast(t("pay.error")); }
    });
    const openFromUrl = () => {
      if (!params.get("codigo")) return;
      const o = find(params.get("codigo"));
      if (o) { trackForm.code.value = o.code; trackForm.email.value = o.customer.email || ""; renderOrder(o, params.get("nuevo") === "1"); }
    };
    openFromUrl();

    const renderMine = () => {
      const list = cloud.concat(orders());
      if (!list.length || !mine) return;
      mine.hidden = false;
      mine.querySelector("ul").innerHTML = list.map((o) =>
        `<li><button type="button" data-code="${escape(o.code)}"><span>${escape(o.code)}</span><span class="muted">${fmtDate(o.createdAt)}, ${euro(o.totals.total)}</span></button></li>`).join("");
    };
    renderMine();
    if (window.ScoponeAuth) window.ScoponeAuth.ready.then(async (st) => {
      if (!st.session) return;
      const { data } = await window.ScoponeAuth.client.from("orders")
        .select("code,status,payment_status,tracking_url,total,items,created_at,ship_street,ship_city,ship_zip,ship_country").order("created_at", { ascending: false });
      cloud = (data || []).map((o) => fromDb(o, st.user.email));
      const h = mine && mine.querySelector("h2"); if (h && cloud.length) h.textContent = t("ac.myOrdersCloud");
      renderMine(); openFromUrl();
      if (params.get("pagato") && !params.get("r") && cloud.some((o) => o.payment === "unpaid")) setTimeout(() => location.replace(location.href + "&r=1"), 5000);
    });
    mine && mine.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-code]"); if (!b) return;
      const o = find(b.dataset.code);
      trackForm.code.value = o.code; trackForm.email.value = o.customer.email || "";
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
