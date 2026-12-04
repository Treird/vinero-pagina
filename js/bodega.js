/* =========================================================
   Panel de la bodega
   Solo para usuarios con rol "winery". La base de datos lo comprueba
   en cada consulta (RLS); aquí solo se decide qué mostrar.
   Para cambiar estados, la base de datos exige 2FA (aal2).
   ========================================================= */
(function () {
  "use strict";
  const root = document.querySelector("[data-bodega]");
  if (!root) return;
  const { t, euro, locale, escape, toast } = window.Scopone;
  const A = window.ScoponeAuth;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const view = (v) => $$("[data-bview]").forEach((el) => { el.hidden = el.dataset.bview !== v; });
  const fmt = (d, time) => new Date(d).toLocaleString(locale(), time ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });
  if (!A) { view("login"); return; }
  const sb = A.client;

  const ORDER_ST = ["received", "preparing", "shipped", "delivered", "cancelled"];
  const VISIT_ST = ["requested", "confirmed", "cancelled"];
  const CLUB_ST = ["pending", "active", "cancelled"];
  const EXP = { visita: "hosp.o1.h", brunello: "hosp.o2.h", gruppi: "hosp.o3.h" };
  let tab = "orders";
  let data = { orders: [], visits: [], club: [], log: [] };
  let canEdit = false;

  const pill = (s, prefix = "") => `<span class="pill pill--${prefix}${escape(s)}">${t((prefix ? "pay." : "ac.st.") + s)}</span>`;
  const opts = (list, cur) => list.map((s) => `<option value="${s}"${s === cur ? " selected" : ""}>${t("ac.st." + s)}</option>`).join("");

  /* ---------- Carga ---------- */
  async function load() {
    const [st, o, v, c, l] = await Promise.all([
      sb.rpc("winery_stats"),
      sb.from("orders").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("bookings").select("*").order("visit_date", { ascending: true }).limit(500),
      sb.from("club_members").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("admin_log").select("*").order("at", { ascending: false }).limit(100)
    ]);
    data = { orders: o.data || [], visits: v.data || [], club: c.data || [], log: l.data || [] };
    renderKpis(st.data || {});
    renderTab();
  }

  function renderKpis(k) {
    const cards = [
      ["bo.k.prepare", k.to_prepare], ["bo.k.unpaid", k.unpaid], ["bo.k.revenue", euro(k.revenue_month || 0)],
      ["bo.k.visits", k.visits_week], ["bo.k.requested", k.visits_requested], ["bo.k.club", k.club_pending], ["bo.k.customers", k.customers]
    ];
    $("[data-kpis]").innerHTML = cards.map(([key, val]) => `<div class="kpi"><b>${escape(val ?? 0)}</b><span>${t(key)}</span></div>`).join("");
  }

  /* ---------- Filtros ---------- */
  function setFilterOptions() {
    const sel = $("[data-bf]");
    const list = tab === "orders" ? ORDER_ST.concat(["unpaid", "paid"]) : tab === "visits" ? VISIT_ST : tab === "club" ? CLUB_ST : [];
    sel.hidden = !list.length;
    sel.innerHTML = `<option value="">${t("bo.all")}</option>` + list.map((s) => `<option value="${s}">${["unpaid", "paid"].includes(s) ? t("pay." + s) : t("ac.st." + s)}</option>`).join("");
  }
  const q = () => $("[data-bq]").value.trim().toLowerCase();
  const f = () => $("[data-bf]").value;
  const match = (...fields) => !q() || fields.some((x) => String(x || "").toLowerCase().includes(q()));

  /* ---------- Pestañas ---------- */
  function renderTab() {
    $$("[data-bpanel]").forEach((p) => { p.hidden = p.dataset.bpanel !== tab; });
    $("[data-bexport]").hidden = tab === "log";
    const box = $(`[data-bpanel="${tab}"]`);
    const empty = `<p class="muted">${t("bo.empty")}</p>`;
    const dis = canEdit ? "" : " disabled";

    if (tab === "orders") {
      const rows = data.orders.filter((o) => (!f() || o.status === f() || o.payment_status === f()) && match(o.code, o.ship_name, o.customer_email));
      box.innerHTML = rows.length ? `<ul class="bo-list">${rows.map((o) => `
        <li class="bo-item" data-id="${o.id}">
          <div class="bo-item__main">
            <b>${escape(o.code)}</b><span class="muted">${fmt(o.created_at, true)}</span>
            <span>${escape(o.ship_name || "")}${o.customer_email ? `, <a href="mailto:${escape(o.customer_email)}">${escape(o.customer_email)}</a>` : ""}</span>
            <small>${o.items.map((i) => `${i.qty} × ${escape(i.name)}`).join(", ")}</small>
            <small class="muted">${escape([o.ship_street, o.ship_zip, o.ship_city, o.ship_country].filter(Boolean).join(", "))}${o.notes ? `, ${escape(o.notes)}` : ""}</small>
          </div>
          <div class="bo-item__side">
            <strong>${euro(o.total)}</strong>${pill(o.payment_status, "pay-")}
            <label class="sr-only" for="st-${o.id}">${t("bo.status")}</label>
            <select id="st-${o.id}" data-field="status"${dis}>${opts(ORDER_ST, o.status)}</select>
            <label class="sr-only" for="tr-${o.id}">${t("bo.tracking")}</label>
            <input id="tr-${o.id}" data-field="tracking_url" type="url" placeholder="${t("bo.tracking")}" value="${escape(o.tracking_url || "")}"${dis}>
            <button type="button" class="btn btn--sm" data-save="orders"${dis}>${t("bo.save")}</button>
          </div>
        </li>`).join("")}</ul>` : empty;
    }

    if (tab === "visits") {
      const today = new Date().toISOString().slice(0, 10);
      const rows = data.visits.filter((v) => (!f() || v.status === f()) && match(v.code, v.customer_email));
      const item = (v) => `
        <li class="bo-item" data-id="${v.id}">
          <div class="bo-item__main">
            <b>${fmt(v.visit_date + "T12:00:00")}, ${escape(v.visit_time)}</b>
            <span>${t(EXP[v.experience])}, ${v.people} ×, ${escape(v.lang)}</span>
            <span class="muted">${escape(v.code)}${v.customer_email ? `, <a href="mailto:${escape(v.customer_email)}">${escape(v.customer_email)}</a>` : ""}</span>
          </div>
          <div class="bo-item__side">
            <strong>${v.total ? euro(v.total) : t("bk.onRequest")}</strong>${pill(v.status)}
            <button type="button" class="btn btn--sm" data-set="bookings" data-value="confirmed"${dis}>${t("bo.confirm")}</button>
            <button type="button" class="btn btn--ghost btn--sm" data-set="bookings" data-value="cancelled"${dis}>${t("bo.cancel")}</button>
          </div>
        </li>`;
      const up = rows.filter((v) => v.visit_date >= today), past = rows.filter((v) => v.visit_date < today).reverse();
      box.innerHTML = rows.length ? `<h3 class="bo-h">${t("bo.upcoming")}</h3>${up.length ? `<ul class="bo-list">${up.map(item).join("")}</ul>` : empty}
        ${past.length ? `<h3 class="bo-h">${t("bo.past")}</h3><ul class="bo-list">${past.map(item).join("")}</ul>` : ""}` : empty;
    }

    if (tab === "club") {
      const rows = data.club.filter((c) => (!f() || c.status === f()) && match(c.customer_email, c.tier));
      box.innerHTML = rows.length ? `<ul class="bo-list">${rows.map((c) => `
        <li class="bo-item" data-id="${c.user_id}">
          <div class="bo-item__main">
            <b>${t("ac.tier", { x: t("club." + c.tier + ".n") })}</b>
            <span>${c.customer_email ? `<a href="mailto:${escape(c.customer_email)}">${escape(c.customer_email)}</a>` : ""}</span>
            <span class="muted">${t("ac.since", { x: fmt(c.created_at) })}</span>
          </div>
          <div class="bo-item__side">
            ${pill(c.status)}
            <label class="sr-only" for="cl-${c.user_id}">${t("bo.status")}</label>
            <select id="cl-${c.user_id}" data-field="status"${dis}>${opts(CLUB_ST, c.status)}</select>
            <button type="button" class="btn btn--sm" data-save="club_members"${dis}>${t("bo.save")}</button>
          </div>
        </li>`).join("")}</ul>` : empty;
    }

    if (tab === "log") {
      const rows = data.log.filter((r) => match(r.actor_email, r.entity_ref, r.field, r.new_value));
      box.innerHTML = rows.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>${t("bo.when")}</th><th>${t("bo.who")}</th><th>${t("bo.what")}</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${fmt(r.at, true)}</td><td>${escape(r.actor_email || "")}</td><td><code>${escape(r.entity)}</code> ${escape(r.entity_ref)}: ${escape(r.field)} <span class="muted">${escape(r.old_value || "∅")}</span> → <b>${escape(r.new_value || "∅")}</b></td></tr>`).join("")}
        </tbody></table></div>` : empty;
    }
  }

  /* ---------- Guardar cambios ---------- */
  async function update(table, id, values) {
    const key = table === "club_members" ? "user_id" : "id";
    const { data: rows, error } = await sb.from(table).update(values).eq(key, id).select();
    if (error || !rows || !rows.length) { toast(t("bo.err")); return false; }
    toast(t("bo.saved"));
    await load();
    return true;
  }
  root.addEventListener("click", async (e) => {
    const tb = e.target.closest("[data-btab]");
    if (tb) {
      tab = tb.dataset.btab;
      $$("[data-btab]").forEach((b) => b.setAttribute("aria-selected", b === tb));
      $("[data-bq]").value = ""; setFilterOptions(); renderTab(); return;
    }
    if (e.target.closest("[data-brefresh]")) return load();
    if (e.target.closest("[data-bexport]")) return exportCsv();
    const save = e.target.closest("[data-save]");
    if (save) {
      const li = save.closest("[data-id]"), values = {};
      li.querySelectorAll("[data-field]").forEach((i) => { values[i.dataset.field] = i.value.trim() || null; });
      if (values.tracking_url && !/^https:\/\//.test(values.tracking_url)) { li.querySelector('[data-field="tracking_url"]').focus(); return; }
      save.disabled = true; await update(save.dataset.save, li.dataset.id, values); save.disabled = false;
    }
    const set = e.target.closest("[data-set]");
    if (set) { set.disabled = true; await update(set.dataset.set, set.closest("[data-id]").dataset.id, { status: set.dataset.value }); }
  });
  $("[data-bq]").addEventListener("input", renderTab);
  $("[data-bf]").addEventListener("change", renderTab);

  /* ---------- CSV ---------- */
  function exportCsv() {
    const sets = {
      orders: [["code", "created_at", "status", "payment_status", "customer_email", "ship_name", "ship_street", "ship_zip", "ship_city", "ship_country", "items", "subtotal", "shipping", "total"],
        data.orders.map((o) => [o.code, o.created_at, o.status, o.payment_status, o.customer_email, o.ship_name, o.ship_street, o.ship_zip, o.ship_city, o.ship_country, o.items.map((i) => `${i.qty}x ${i.name}`).join(" | "), o.subtotal, o.shipping, o.total])],
      visits: [["code", "visit_date", "visit_time", "experience", "people", "lang", "status", "total", "customer_email"],
        data.visits.map((v) => [v.code, v.visit_date, v.visit_time, v.experience, v.people, v.lang, v.status, v.total, v.customer_email])],
      club: [["customer_email", "tier", "status", "created_at"], data.club.map((c) => [c.customer_email, c.tier, c.status, c.created_at])]
    };
    const [head, rows] = sets[tab];
    const cell = (x) => { const s = x == null ? "" : String(x); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = "﻿" + [head, ...rows].map((r) => r.map(cell).join(";")).join("\n"); // ; para Excel en italiano
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `scopone-${tab}-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- Arranque ---------- */
  (async () => {
    const st = await A.ready;
    if (!st.session) return view("login");
    if (!st.profile || st.profile.role !== "winery") return view("forbidden");
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    canEdit = !!aal && aal.currentLevel === "aal2";
    $("[data-mfa-warn]").hidden = canEdit;
    view("panel"); setFilterOptions();
    await load();
  })();
})();
