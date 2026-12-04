/* Conexión con Supabase y servicios externos.
   La URL y la clave PUBLICABLE pueden ir en la web: la seguridad la ponen las
   reglas RLS de la base de datos (supabase/schema.sql).
   NUNCA pongas aquí la clave secreta (sb_secret_…), la contraseña de la base de datos,
   la clave secreta de Stripe (sk_…) ni la clave secreta de Turnstile. */
window.SCOPONE_SUPABASE = {
  url: "https://qvrtelyfrymjwpuhldat.supabase.co",
  key: "sb_publishable_mRwX6nqhdTZNeJ3lXbgpDw_SBNv9ldC",

  // Pagos: "demo" (sin cobro) o "stripe" (cuando las Edge Functions estén desplegadas)
  payments: "demo",

  // CAPTCHA Cloudflare Turnstile: pega aquí la "Site Key" PÚBLICA (0x4AAA…).
  // Vacío = sin CAPTCHA. Actívalo también en Supabase → Authentication → Attack Protection.
  turnstileSiteKey: ""
};
