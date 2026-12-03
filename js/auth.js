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

  const api = {
    client,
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
