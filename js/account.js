/* =========================================================
   Página "Il mio account"
   Acceso: Google, email + contraseña, enlace mágico, recuperación
   Cuenta: pedidos, visitas, club, datos, 2FA, exportar y borrar
   ========================================================= */
(function () {
  "use strict";
  const root = document.querySelector("[data-account]");
  if (!root) return;
  const { t, euro, locale, escape, toast } = window.Scopone;
  const A = window.ScoponeAuth;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];

  const views = { loading: $('[data-view="loading"]'), auth: $('[data-view="auth"]'), dash: $('[data-view="dash"]') };
  function show(v) { Object.entries(views).forEach(([k, el]) => { el.hidden = k !== v; }); }
  function msg(text, type = "err", el = $("[data-msg]")) {
    el.innerHTML = text ? `<div class="notice ${type === "ok" ? "notice--ok" : "notice--err"}"><p>${text}</p></div>` : "";
  }
  const dashMsg = (text, type) => msg(text, type, $("[data-dash-msg]"));
  function busy(form, on) { const b = form.querySelector("[type=submit]"); if (b) { b.disabled = on; b.classList.toggle("is-busy", on); } }
  const fmtDate = (d, time) => new Date(d).toLocaleDateString(locale(), time ? { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "long", year: "numeric" });

  function errText(e) {
    const code = (e && (e.code || e.error_code)) || "";
    const m = ((e && e.message) || "").toLowerCase();
    if (e && e.status === 429 || code.includes("rate") || m.includes("rate limit")) return t("ac.err.rate");
    if (code === "invalid_credentials" || m.includes("invalid login")) return t("ac.err.invalid");
    if (code === "email_not_confirmed" || m.includes("not confirmed")) return t("ac.err.notConfirmed");
    if (code === "weak_password" || m.includes("password")) return t("ac.err.weak");
    if (code === "user_already_exists") return t("ac.err.exists");
    if (code.includes("mfa") || m.includes("code") || m.includes("otp")) return t("ac.err.code");
    return t("ac.err.generic");
  }

  if (!A) { show("auth"); msg(t("ac.err.generic")); return; }
  const sb = A.client;

  /* ---------- Formularios de acceso ---------- */
  function showForm(name) {
    $$("[data-form]", views.auth).forEach((f) => { f.hidden = f.dataset.form !== name; });
    const tabs = name === "login" || name === "signup";
    $(".auth__tabs").hidden = !tabs; $("[data-google]").hidden = !tabs; $(".auth__or").hidden = !tabs;
    $$("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name));
    msg("");
    const first = $(`[data-form="${name}"] input`); if (first && document.activeElement !== first) first.focus({ preventScroll: true });
  }
  root.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab]"); if (tab) showForm(tab.dataset.tab);
    const go = e.target.closest("[data-go]"); if (go) showForm(go.dataset.go);
  });

  // Fuerza de la contraseña (orientativa)
  const pw = $("#s-pw"), meter = $(".pw-meter i"), pwLabel = $("[data-pw-label]");
  pw && pw.addEventListener("input", () => {
    const v = pw.value; let s = 0;
    if (v.length >= 10) s++; if (v.length >= 14) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v) || /[^A-Za-z0-9]/.test(v)) s++;
    if (/^(.)\1+$/.test(v) || /password|123456|qwerty|scopone/i.test(v)) s = 0;
    const lvl = v.length < 10 ? 0 : s >= 3 ? 2 : 1;
    meter.style.width = v ? `${[25, 60, 100][lvl]}%` : "0";
    meter.dataset.lvl = lvl;
    pwLabel.textContent = v ? [t("ac.pw.weak"), t("ac.pw.ok"), t("ac.pw.good")][lvl] : t("ac.pwHint");
  });

  function valid(form) {
    const bad = [...form.querySelectorAll("[required]")].find((i) => !i.checkValidity());
    if (bad) { bad.focus(); bad.reportValidity(); return false; }
    return true;
  }

  // Google: antes comprobamos si el proveedor está activado en el proyecto
  $("[data-google]").addEventListener("click", async () => {
    try {
      const r = await fetch(window.SCOPONE_SUPABASE.url + "/auth/v1/settings", { headers: { apikey: window.SCOPONE_SUPABASE.key } });
      const s = await r.json();
      if (!s.external || !s.external.google) { msg(t("ac.err.google")); return; }
    } catch (e) { /* si falla la comprobación, lo intentamos igual */ }
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: A.accountUrl(), queryParams: { prompt: "select_account" } } });
    if (error) msg(errText(error));
  });

  $('[data-form="login"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; if (!valid(f)) return;
    const captchaToken = A.captchaToken(f); if (captchaToken === null) return msg(t("ac.captcha"));
    busy(f, true);
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value, options: { captchaToken } });
    busy(f, false); A.resetCaptcha(f);
    if (error) return msg(errText(error));
    f.reset(); route();
  });

  $("[data-magic]").addEventListener("click", async () => {
    const f = $('[data-form="login"]'); const email = f.email;
    if (!email.checkValidity() || !email.value) { email.focus(); email.reportValidity(); return; }
    const captchaToken = A.captchaToken(f); if (captchaToken === null) return msg(t("ac.captcha"));
    await sb.auth.signInWithOtp({ email: email.value.trim(), options: { shouldCreateUser: false, emailRedirectTo: A.accountUrl(), captchaToken } });
    A.resetCaptcha(f);
    msg(t("ac.checkEmailLogin"), "ok"); // mismo mensaje exista o no la cuenta
  });

  $('[data-form="signup"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target;
    if (!f.age.checked) { msg(t("ac.err.age")); f.age.focus(); return; }
    if (!valid(f)) return;
    const captchaToken = A.captchaToken(f); if (captchaToken === null) return msg(t("ac.captcha"));
    busy(f, true);
    const { error } = await sb.auth.signUp({
      email: f.email.value.trim(), password: f.password.value,
      options: { emailRedirectTo: A.accountUrl(), captchaToken, data: { full_name: f.name.value.trim(), lang: window.Scopone.lang(), age_ok: "true", marketing: String(f.marketing.checked) } }
    });
    busy(f, false); A.resetCaptcha(f);
    if (error && (error.code === "weak_password" || error.status === 429 || (error.message || "").toLowerCase().includes("password"))) return msg(errText(error));
    f.reset(); meter.style.width = "0"; pwLabel.textContent = t("ac.pwHint");
    msg(t("ac.checkEmail"), "ok"); // no revelamos si el email ya estaba registrado
  });

  $('[data-form="forgot"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; if (!valid(f)) return;
    const captchaToken = A.captchaToken(f); if (captchaToken === null) return msg(t("ac.captcha"));
    busy(f, true);
    await sb.auth.resetPasswordForEmail(f.email.value.trim(), { redirectTo: A.accountUrl(), captchaToken });
    busy(f, false); A.resetCaptcha(f); msg(t("ac.checkEmailReset"), "ok");
  });

  $('[data-form="reset"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; if (!valid(f)) return;
    if (f.password.value !== f.password2.value) return msg(t("ac.err.match"));
    busy(f, true);
    const { error } = await sb.auth.updateUser({ password: f.password.value });
    busy(f, false);
    if (error) return msg(errText(error));
    toast(t("ac.pwChanged")); f.reset(); route();
  });

  $('[data-form="mfa"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; if (!valid(f)) return;
    busy(f, true);
    const { data } = await sb.auth.mfa.listFactors();
    const factor = data && data.totp && data.totp[0];
    const { error } = factor ? await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: f.code.value.trim() }) : { error: { message: "code" } };
    busy(f, false);
    if (error) return msg(t("ac.err.code"));
    f.reset(); route();
  });

  /* ---------- Panel de la cuenta ---------- */
  let state = null;

  const statusPill = (s) => `<span class="pill pill--${escape(s)}">${t("ac.st." + s)}</span>`;
  const empty = (text, href, cta) => `<div class="empty-card"><p>${text}</p><a class="btn btn--ghost btn--sm" href="${href}">${cta}</a></div>`;

  async function renderLists() {
    const [o, b, c] = await Promise.all([
      sb.from("orders").select("code,status,payment_status,total,items,created_at,tracking_url").order("created_at", { ascending: false }),
      sb.from("bookings").select("code,experience,visit_date,visit_time,people,total,status").order("visit_date", { ascending: false }),
      sb.from("club_members").select("tier,status,created_at").maybeSingle()
    ]);
    const orders = o.data || [], visits = b.data || [], club = c.data;
    $('[data-list="orders"]').innerHTML = orders.length ? `<ul class="rows">${orders.map((x) => `
      <li class="row"><div><b>${escape(x.code)}</b><span class="muted">${fmtDate(x.created_at)}</span><small>${x.items.map((i) => `${i.qty} × ${escape(i.name)}`).join(", ")}</small></div>
        <div class="row__end"><span class="pill pill--pay-${escape(x.payment_status)}">${t("pay." + x.payment_status)}</span>${statusPill(x.status)}<strong>${euro(x.total)}</strong><a class="link-more" href="pedido.html?codigo=${encodeURIComponent(x.code)}">${t("ac.track")}</a></div></li>`).join("")}</ul>`
      : empty(t("ac.noOrders"), "tienda.html", t("ac.goShop"));
    const expName = { visita: "hosp.o1.h", brunello: "hosp.o2.h", gruppi: "hosp.o3.h" };
    $('[data-list="visits"]').innerHTML = visits.length ? `<ul class="rows">${visits.map((v) => `
      <li class="row"><div><b>${t(expName[v.experience])}</b><span class="muted">${fmtDate(v.visit_date + "T12:00:00")}, ${escape(v.visit_time)}</span><small>${escape(v.code)}, ${v.people} ×</small></div>
        <div class="row__end">${statusPill(v.status)}<strong>${v.total ? euro(v.total) : t("bk.onRequest")}</strong></div></li>`).join("")}</ul>`
      : empty(t("ac.noVisits"), "hospitalidad.html", t("ac.goVisit"));
    $('[data-list="club"]').innerHTML = club ? `<div class="row"><div><b>${t("ac.tier", { x: t("club." + club.tier + ".n") })}</b><span class="muted">${t("ac.since", { x: fmtDate(club.created_at) })}</span></div><div class="row__end">${statusPill(club.status)}<a class="link-more" href="club.html">${t("ac.goClub")}</a></div></div>`
      : empty(t("ac.noClub"), "club.html", t("ac.goClub"));
    return { orders, visits, club };
  }

  function fillProfile() {
    const p = state.profile || {};
    const f = $('[data-form="profile"]');
    ["full_name", "phone", "street", "city", "zip", "country"].forEach((k) => { f[k].value = p[k] || ""; });
    f.lang.value = p.lang || window.Scopone.lang();
    f.marketing_opt_in.checked = !!p.marketing_opt_in;
    $("[data-age-banner]").hidden = !!p.age_confirmed_at;
  }

  async function renderSecurity() {
    const user = state.user;
    const hasEmail = (user.identities || []).some((i) => i.provider === "email");
    $("[data-pw-block]").hidden = !hasEmail;
    $("[data-google-note]").hidden = hasEmail;
    const { data } = await sb.auth.mfa.listFactors();
    const verified = (data && data.totp || []).find((f) => f.status === "verified");
    $("[data-mfa-status]").textContent = verified ? t("ac.mfaOn") : t("ac.mfaOff");
    const btn = $("[data-mfa-toggle]");
    btn.textContent = verified ? t("ac.mfaDisable") : t("ac.mfaEnable");
    btn.dataset.factor = verified ? verified.id : "";
    btn.hidden = false;
    $("[data-mfa-setup]").hidden = true;
  }

  async function renderDash() {
    show("dash");
    $("[data-hello]").textContent = t("ac.hello", { x: A.displayName(state.user, state.profile).split(" ")[0] });
    $("[data-delete-label]").textContent = t("ac.deleteType", { x: t("ac.deleteWord") });
    fillProfile();
    $("[data-winery-link]").hidden = !(state.profile && state.profile.role === "winery");
    await Promise.all([renderLists(), renderSecurity()]);
  }

  $("[data-age-confirm]").addEventListener("click", async () => {
    const { error } = await sb.from("profiles").update({ age_confirmed_at: new Date().toISOString() }).eq("id", state.user.id);
    if (error) return dashMsg(errText(error));
    state = await A.refresh(); fillProfile(); toast(t("ac.saved"));
  });

  $('[data-form="profile"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; busy(f, true);
    const upd = {}; ["full_name", "phone", "street", "city", "zip", "country", "lang"].forEach((k) => { upd[k] = f[k].value.trim() || null; });
    upd.lang = upd.lang || "it"; upd.marketing_opt_in = f.marketing_opt_in.checked;
    const { error } = await sb.from("profiles").update(upd).eq("id", state.user.id);
    busy(f, false);
    if (error) return dashMsg(errText(error));
    state = await A.refresh(); toast(t("ac.saved"));
    $("[data-hello]").textContent = t("ac.hello", { x: A.displayName(state.user, state.profile).split(" ")[0] });
  });

  $('[data-form="changepw"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; if (!valid(f)) return;
    busy(f, true); const { error } = await sb.auth.updateUser({ password: f.password.value }); busy(f, false);
    if (error) return dashMsg(errText(error));
    f.reset(); toast(t("ac.pwChanged"));
  });

  let enrolling = null;
  $("[data-mfa-toggle]").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.factor) {
      const { error } = await sb.auth.mfa.unenroll({ factorId: btn.dataset.factor });
      if (error) return dashMsg(errText(error));
      await sb.auth.refreshSession(); toast(t("ac.mfaRemoved")); return renderSecurity();
    }
    // limpia intentos anteriores sin verificar y empieza uno nuevo
    const { data: list } = await sb.auth.mfa.listFactors();
    for (const f of (list && list.all) || []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Scopone " + new Date().toISOString().slice(0, 10) });
    if (error) return dashMsg(errText(error));
    enrolling = data.id;
    $("[data-mfa-qr]").innerHTML = `<img src="${data.totp.qr_code}" alt="QR 2FA" width="180" height="180">`;
    $("[data-mfa-secret]").textContent = data.totp.secret;
    $("[data-mfa-setup]").hidden = false; btn.hidden = true;
    $("#e-code").focus();
  });
  $('[data-form="mfaenroll"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target; if (!valid(f) || !enrolling) return;
    busy(f, true);
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: enrolling, code: f.code.value.trim() });
    busy(f, false);
    if (error) return dashMsg(t("ac.err.code"));
    enrolling = null; f.reset(); toast(t("ac.mfaDone")); renderSecurity();
  });

  root.addEventListener("click", async (e) => {
    if (e.target.closest("[data-logout]")) { await sb.auth.signOut(); state = null; route(); }
    if (e.target.closest("[data-logout-all]")) { await sb.auth.signOut({ scope: "global" }); state = null; route(); }
    if (e.target.closest("[data-export]")) {
      const lists = await renderLists();
      const data = {
        exported_at: new Date().toISOString(),
        account: { email: state.user.email, created_at: state.user.created_at, providers: (state.user.identities || []).map((i) => i.provider) },
        profile: state.profile, orders: lists.orders, visits: lists.visits, club: lists.club
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: "scopone-miei-dati.json" });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  });

  $('[data-form="delete"]').addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target;
    if (f.word.value.trim().toUpperCase() !== t("ac.deleteWord")) { f.word.focus(); return; }
    busy(f, true);
    const { error } = await sb.rpc("delete_my_account");
    busy(f, false);
    if (error) return dashMsg(errText(error));
    await sb.auth.signOut({ scope: "local" });
    state = null; show("auth"); showForm("login"); msg(t("ac.deleted"), "ok");
  });

  /* ---------- Arranque ---------- */
  let recovering = false;
  sb.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") { recovering = true; show("auth"); showForm("reset"); }
  });

  async function route() {
    state = await A.refresh();
    if (recovering) return;
    if (!state.session) { show("auth"); showForm(location.hash === "#crea" ? "signup" : "login"); return; }
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") { show("auth"); showForm("mfa"); return; }
    renderDash();
  }

  // errores devueltos en la URL (p. ej. enlace caducado o proveedor no activado)
  const params = new URLSearchParams(location.search + "&" + location.hash.replace(/^#/, ""));
  let urlErr = params.get("error_description") || params.get("error");

  // Enlaces de los correos (plantillas propias): ?token_hash=…&type=email|recovery|email_change
  async function fromEmailLink() {
    const th = params.get("token_hash"), type = params.get("type");
    if (!th || !["email", "recovery", "email_change", "signup", "magiclink", "invite"].includes(type)) return;
    history.replaceState(null, "", location.pathname);
    const { error } = await sb.auth.verifyOtp({ token_hash: th, type });
    if (error) { urlErr = "link"; return; }
    if (type === "recovery") recovering = true;
  }

  A.mountCaptchas(root);
  fromEmailLink().then(route).then(() => {
    if (recovering) { show("auth"); showForm("reset"); }
    if (urlErr) { show("auth"); showForm("login"); msg(/provider/i.test(urlErr) ? t("ac.err.google") : t("ac.err.generic")); history.replaceState(null, "", location.pathname); }
  });
})();
