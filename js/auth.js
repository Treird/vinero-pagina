/* =========================================================
   Cliente de Supabase compartido
   window.ScoponeAuth.ready → promesa con { session, user, profile }
   Se carga solo en las páginas que lo necesitan (cuenta, compra,
   seguimiento, visitas, club).
   ========================================================= */
(function () {
  "use strict";
  const cfg = window.SCOPONE_SUPABASE;
  if (!cfg || !window.supabase) { window.ScoponeAuth = null; return; }

  const client = window.supabase.createClient(cfg.url, cfg.key, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  // URL de vuelta tras Google / enlaces de email: la página de cuenta del idioma actual
  const accountUrl = () => location.origin + location.pathname.replace(/[^/]*$/, "") + "account.html";

  async function load() {
    try {
      const { data } = await client.auth.getSession();
      const session = data.session || null;
      let profile = null;
      if (session) {
        const r = await client.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
        profile = r.data || null;
      }
      return { session, user: session ? session.user : null, profile };
    } catch (e) {
      return { session: null, user: null, profile: null, error: e };
    }
  }

  /* ---------- CAPTCHA (Cloudflare Turnstile) ---------- */
  const widgets = new Map();
  let tsLoading = null;
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (tsLoading) return tsLoading;
    tsLoading = new Promise((res, rej) => {
      window.__tsReady = res;
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__tsReady";
      s.async = true; s.onerror = rej;
      document.head.appendChild(s);
    });
    return tsLoading;
  }
  async function mountCaptchas(root) {
    if (!cfg.turnstileSiteKey) return;
    await loadTurnstile();
    (root || document).querySelectorAll("[data-captcha]").forEach((el) => {
      if (widgets.has(el)) return;
      const id = window.turnstile.render(el, {
        sitekey: cfg.turnstileSiteKey,
        language: document.documentElement.lang,
        theme: document.documentElement.dataset.theme === "night" ? "dark" : "light",
        size: "flexible"
      });
      widgets.set(el, id);
    });
  }
  // Devuelve el token del CAPTCHA del formulario (o undefined si no hay CAPTCHA configurado)
  function captchaToken(form) {
    if (!cfg.turnstileSiteKey || !window.turnstile) return undefined;
    const el = form.querySelector("[data-captcha]");
    const id = el && widgets.get(el);
    return id !== undefined ? (window.turnstile.getResponse(id) || null) : undefined;
  }
  function resetCaptcha(form) {
    const el = form && form.querySelector("[data-captcha]");
    const id = el && widgets.get(el);
    if (id !== undefined && window.turnstile) window.turnstile.reset(id);
  }

  const api = {
    client,
    captchaEnabled: !!cfg.turnstileSiteKey,
    mountCaptchas, captchaToken, resetCaptcha,
    payments: cfg.payments === "stripe" ? "stripe" : "demo",
    accountUrl,
    ready: load(),
    refresh() { api.ready = load(); return api.ready; },
    displayName(user, profile) {
      return (profile && profile.full_name) || (user && (user.user_metadata.full_name || user.user_metadata.name)) || (user && user.email) || "";
    }
  };
  window.ScoponeAuth = api;

  // la cabecera muestra la inicial del usuario cuando hay sesión
  client.auth.onAuthStateChange(() => { setTimeout(() => document.dispatchEvent(new CustomEvent("auth:change")), 0); });
})();
