/* Club Amici di Scopone: elegir nivel e inscribirse (demo, sin cobros) */
(function () {
  "use strict";
  const form = document.getElementById("club-form");
  if (!form) return;
  const { t, store, escape } = window.Scopone;
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-tier]");
    if (a) form.tier.value = a.dataset.tier;
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll("[required]")].find((i) => !i.checkValidity());
    if (bad) { bad.focus(); bad.reportValidity(); return; }
    const data = Object.fromEntries(new FormData(form));
    const list = store.get("scopone_club", []); list.push({ ...data, at: new Date().toISOString() }); store.set("scopone_club", list);
    const tier = form.tier.options[form.tier.selectedIndex].text;
    document.getElementById("club-result").innerHTML = `<div class="notice notice--ok"><p>${t("club.done", { email: escape(data.email), tier: escape(tier) })}</p></div>`;
    form.reset(); form.tier.value = data.tier;
  });
})();
