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
  const note = form.querySelector("[data-auth-note]");
  const A = window.ScoponeAuth;
  if (A) A.ready.then((s) => {
    if (s.session) {
      if (!form.name.value) form.name.value = A.displayName(s.user, s.profile);
      if (!form.email.value) form.email.value = s.user.email;
    } else { note.innerHTML = `<p>${t("ac.loginToClub")}</p>`; note.hidden = false; }
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const bad = [...form.querySelectorAll("[required]")].find((i) => !i.checkValidity());
    if (bad) { bad.focus(); bad.reportValidity(); return; }
    const data = Object.fromEntries(new FormData(form));
    const s = A ? await A.ready : null;
    if (s && s.session) {
      const { error } = await A.client.from("club_members").upsert({ tier: data.tier }, { onConflict: "user_id" });
      if (error) { document.getElementById("club-result").innerHTML = `<div class="notice notice--err"><p>${t("ac.err.generic")}</p></div>`; return; }
      const tierName = form.tier.options[form.tier.selectedIndex].text;
      document.getElementById("club-result").innerHTML = `<div class="notice notice--ok"><p>${t("club.done", { email: escape(s.user.email), tier: escape(tierName) })}</p><p><a href="account.html#club">${t("nav.account")}</a></p></div>`;
      return;
    }
    const list = store.get("scopone_club", []); list.push({ ...data, at: new Date().toISOString() }); store.set("scopone_club", list);
    const tier = form.tier.options[form.tier.selectedIndex].text;
    document.getElementById("club-result").innerHTML = `<div class="notice notice--ok"><p>${t("club.done", { email: escape(data.email), tier: escape(tier) })}</p></div>`;
    form.reset(); form.tier.value = data.tier;
  });
})();
