/* =========================================================
   Reserva de visitas con calendario
   Demo: disponibilidad generada (algunos días completos), precios
   de prueba y pago simulado. Se conectará a un sistema real
   (p. ej. calendario de la bodega + Stripe) en la versión final.
   ========================================================= */
(function () {
  "use strict";
  const root = document.querySelector("[data-booking]");
  if (!root) return;
  const { t, euro, locale, store, escape } = window.Scopone;
  const VIS = window.SCOPONE_VISITS;
  const SLOTS = ["10:30", "12:30", "15:00", "17:00"];
  const st = { exp: "visita", date: null, time: null, month: null };

  // precios en las tarjetas
  root.querySelectorAll("[data-price]").forEach((el) => {
    const v = VIS[el.dataset.price];
    el.textContent = v.price ? `${euro(v.price)} ${t("bk.perPerson")}, ${t("bk.duration", { x: v.min })}` : `${t("bk.onRequest")}, ${t("bk.duration", { x: v.min })}`;
  });

  // disponibilidad de prueba, estable para cada día
  const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const freeSlots = (d) => SLOTS.filter((s) => hash(iso(d) + s + st.exp) % 5 !== 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const minDay = new Date(today); minDay.setDate(today.getDate() + 1);
  const maxDay = new Date(today); maxDay.setDate(today.getDate() + 120);
  st.month = new Date(minDay.getFullYear(), minDay.getMonth(), 1);

  const cal = root.querySelector("[data-cal]");
  const slotsBox = root.querySelector("[data-slots]");
  const form = root.querySelector("[data-booking-form]");

  function renderCal() {
    const m = st.month;
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // lunes primero
    const wk = [...Array(7)].map((_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(), { weekday: "narrow" }));
    const prevOk = new Date(m.getFullYear(), m.getMonth(), 0) >= minDay;
    const nextOk = new Date(m.getFullYear(), m.getMonth() + 1, 1) <= maxDay;
    let cells = "";
    for (let i = 0; i < offset; i++) cells += "<span></span>";
    for (let d = 1; d <= days; d++) {
      const date = new Date(m.getFullYear(), m.getMonth(), d);
      const out = date < minDay || date > maxDay;
      const full = !out && freeSlots(date).length === 0;
      const sel = st.date && iso(st.date) === iso(date);
      const label = date.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
      cells += `<button type="button" class="cal__day${sel ? " is-selected" : ""}${full ? " is-full" : ""}" data-day="${iso(date)}" ${out || full ? "disabled" : ""} aria-pressed="${!!sel}" aria-label="${label}${full ? ", " + t("bk.full") : ""}">${d}</button>`;
    }
    cal.innerHTML = `
      <div class="cal__head">
        <button type="button" class="icon-btn" data-month="-1" ${prevOk ? "" : "disabled"} aria-label="${t("bk.prev")}">‹</button>
        <strong>${m.toLocaleDateString(locale(), { month: "long", year: "numeric" })}</strong>
        <button type="button" class="icon-btn" data-month="1" ${nextOk ? "" : "disabled"} aria-label="${t("bk.next")}">›</button>
      </div>
      <div class="cal__grid cal__grid--wk" aria-hidden="true">${wk.map((w) => `<span>${w}</span>`).join("")}</div>
      <div class="cal__grid">${cells}</div>`;
  }

  function renderSlots() {
    if (!st.date) { slotsBox.innerHTML = `<p class="muted">${t("bk.pickDay")}</p>`; return; }
    const free = freeSlots(st.date);
    slotsBox.innerHTML = `<p class="slots__date">${st.date.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</p>
      <div class="slots__list">${SLOTS.map((s) => `<button type="button" class="slot${st.time === s ? " is-selected" : ""}" data-slot="${s}" ${free.includes(s) ? "" : "disabled"} aria-pressed="${st.time === s}">${s}${free.includes(s) ? "" : ` <small>${t("bk.full")}</small>`}</button>`).join("")}</div>`;
  }

  function renderTotal() {
    const v = VIS[st.exp];
    const n = Math.max(1, Math.min(6, +form.people.value || 1));
    const expName = root.querySelector(`input[name=exp][value="${st.exp}"]`).closest(".exp").querySelector("b").textContent;
    form.querySelector("[data-summary]").textContent = st.date && st.time
      ? t("bk.summary", { exp: expName, date: st.date.toLocaleDateString(locale(), { day: "numeric", month: "long" }), time: st.time, n })
      : t("bk.pickDay");
    form.querySelector("[data-total]").textContent = v.price ? euro(v.price * n) : t("bk.onRequest");
    form.querySelector("[data-pay]").textContent = v.price ? t("bk.pay") : t("bk.request");
  }

  root.addEventListener("click", (e) => {
    const day = e.target.closest("[data-day]"), mon = e.target.closest("[data-month]"), slot = e.target.closest("[data-slot]");
    if (day) { const [y, m, d] = day.dataset.day.split("-").map(Number); st.date = new Date(y, m - 1, d); st.time = null; renderCal(); renderSlots(); renderTotal(); cal.querySelector(".is-selected")?.focus(); }
    if (mon) { st.month = new Date(st.month.getFullYear(), st.month.getMonth() + +mon.dataset.month, 1); renderCal(); }
    if (slot) { st.time = slot.dataset.slot; renderSlots(); renderTotal(); }
  });
  root.addEventListener("change", (e) => {
    if (e.target.name === "exp") { st.exp = e.target.value; st.time = null; renderCal(); renderSlots(); renderTotal(); }
  });
  form.people.addEventListener("input", renderTotal);

  const stObj = st;
  const st_exp = () => st.exp, st_date = () => st.date, st_time = () => st.time;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const out = form.querySelector("[data-booking-result]");
    if (!st.date || !st.time) { out.innerHTML = `<div class="notice"><p>${t("bk.pickDay")}</p></div>`; cal.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const bad = [...form.querySelectorAll("[required]")].find((i) => !i.checkValidity());
    if (bad) { bad.focus(); bad.reportValidity(); return; }
    const data = Object.fromEntries(new FormData(form));
    const A = window.ScoponeAuth;
    const ses = A ? await A.ready : null;
    if (ses && ses.session) {
      const { data: row, error } = await A.client.from("bookings")
        .insert({ experience: st_exp(), visit_date: iso(st_date()), visit_time: st_time(), people: Math.max(1, Math.min(6, +data.people || 1)), lang: data.lang })
        .select("code").single();
      if (error) { out.innerHTML = `<div class="notice notice--err"><p>${t("ac.err.generic")}</p></div>`; return; }
      out.innerHTML = `<div class="notice notice--ok"><p>${t("bk.done", { code: escape(row.code), date: stObj.date.toLocaleDateString(locale(), { day: "numeric", month: "long" }), time: stObj.time, email: escape(ses.user.email) })}</p><p><a href="account.html#visite">${t("nav.account")}</a></p></div>`;
      return;
    }
    const code = "VIS-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const list = store.get("scopone_visits", []);
    list.push({ code, exp: st.exp, date: iso(st.date), time: st.time, ...data, at: new Date().toISOString() });
    store.set("scopone_visits", list);
    out.innerHTML = `<div class="notice notice--ok"><p>${t("bk.done", { code, date: st.date.toLocaleDateString(locale(), { day: "numeric", month: "long" }), time: st.time, email: escape(data.email) })}</p><p>${t("ac.loginToBook")}</p></div>`;
  });

  renderCal(); renderSlots(); renderTotal();
  if (window.ScoponeAuth) window.ScoponeAuth.ready.then((s) => {
    if (!s.session) return;
    if (!form.name.value) form.name.value = window.ScoponeAuth.displayName(s.user, s.profile);
    if (!form.email.value) form.email.value = s.user.email;
  });
})();
