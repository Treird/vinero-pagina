/* =========================================================
   Consentimiento de cookies
   Pensado según las pautas del Garante Privacy (2021):
   - "Rifiuta" tan visible como "Accetta"; cerrar con la X = rechazar
   - categorías activables una a una, nada activo por defecto
   - la elección dura 6 meses y se puede cambiar desde el pie
   Lo necesario (carrito, idioma, tema, edad) no pide permiso.
   ========================================================= */
(function () {
  "use strict";
  const { t, store } = window.Scopone;
  const KEY = "scopone_consent";
  const VERSION = 1;
  const MAX_AGE = 1000 * 60 * 60 * 24 * 182; // ~6 meses
  const CATS = ["ext", "stats", "mkt"];

  function read() {
    const c = store.get(KEY, null);
    if (!c || c.v !== VERSION || Date.now() - c.at > MAX_AGE) return null;
    return c;
  }
  let state = read();
  const has = (cat) => !!(state && state.choices && state.choices[cat]);

  function save(choices) {
    state = { v: VERSION, at: Date.now(), choices };
    store.set(KEY, state);
    closeAll();
    document.dispatchEvent(new CustomEvent("consent:change", { detail: choices }));
  }
  const all = (v) => CATS.reduce((o, k) => (o[k] = v, o), {});

  /* ---------- Banner ---------- */
  function banner() {
    if (document.querySelector(".ck-banner")) return;
    const el = document.createElement("section");
    el.className = "ck-banner";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-labelledby", "ck-title");
    el.innerHTML = `
      <button class="ck-x" type="button" data-ck="reject" aria-label="${t("ck.close")}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button>
      <h2 id="ck-title">${t("ck.title")}</h2>
      <p>${t("ck.text")} <a href="cookie.html">${t("ck.policy")}</a></p>
      <div class="ck-actions">
        <button class="btn" type="button" data-ck="reject">${t("ck.reject")}</button>
        <button class="btn" type="button" data-ck="accept">${t("ck.accept")}</button>
        <button class="btn btn--ghost" type="button" data-ck="custom">${t("ck.custom")}</button>
      </div>`;
    document.body.appendChild(el);
  }

  /* ---------- Panel de preferencias ---------- */
  function prefs() {
    closeAll();
    const row = (k, locked) => `
      <div class="ck-row">
        <div><h3>${t("ck." + k)}</h3><p>${t("ck." + k + ".d")}</p></div>
        ${locked ? `<span class="ck-always">${t("ck.always")}</span>` :
        `<label class="switch"><input type="checkbox" data-cat="${k}" ${has(k) ? "checked" : ""}><span class="switch__ui" aria-hidden="true"></span><span class="sr-only">${t("ck." + k)}</span></label>`}
      </div>`;
    const el = document.createElement("div");
    el.className = "ck-modal";
    el.innerHTML = `
      <div class="ck-modal__box" role="dialog" aria-modal="true" aria-labelledby="ck-p-title">
        <button class="ck-x" type="button" data-ck="close" aria-label="${t("ck.close")}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
        <h2 id="ck-p-title">${t("ck.prefsTitle")}</h2>
        ${row("nec", true)}${row("ext")}${row("stats")}${row("mkt")}
        <div class="ck-actions">
          <button class="btn" type="button" data-ck="reject">${t("ck.reject")}</button>
          <button class="btn" type="button" data-ck="accept">${t("ck.accept")}</button>
          <button class="btn btn--ghost" type="button" data-ck="save">${t("ck.save")}</button>
        </div>
        <p class="small"><a href="cookie.html">${t("ck.policy")}</a></p>
      </div>`;
    document.body.appendChild(el);
    el.querySelector("input, button").focus();
  }

  function closeAll() { document.querySelectorAll(".ck-banner, .ck-modal").forEach((e) => e.remove()); }

  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-ck], [data-cookie-prefs], [data-consent-ext]");
    if (!b) return;
    if (b.matches("[data-cookie-prefs]")) return prefs();
    if (b.matches("[data-consent-ext]")) { const c = Object.assign(all(false), state ? state.choices : {}, { ext: true }); save(c); return; }
    const a = b.dataset.ck;
    if (a === "accept") save(all(true));
    else if (a === "reject") save(all(false));
    else if (a === "custom") prefs();
    else if (a === "close") { closeAll(); if (!state) banner(); }
    else if (a === "save") {
      const c = all(false);
      document.querySelectorAll(".ck-modal [data-cat]").forEach((i) => { c[i.dataset.cat] = i.checked; });
      save(c);
      window.Scopone.toast(t("ck.saved"));
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.querySelector(".ck-modal")) { closeAll(); if (!state) banner(); } });

  // El aviso de edad va primero; el banner aparece después
  function maybeBanner() { if (!state && !document.querySelector(".age-gate")) banner(); }
  maybeBanner();
  document.addEventListener("click", (e) => { if (e.target.closest("[data-age]")) setTimeout(maybeBanner, 50); });

  window.ScoponeConsent = { has, open: prefs };
})();
