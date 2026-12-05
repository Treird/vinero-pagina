// create-checkout: crea la página de pago de Stripe para un pedido del usuario.
// El navegador solo envía el código del pedido: importes y productos se leen de la base de datos.
import Stripe from "npm:stripe@17.7.0";
import { createClient } from "npm:@supabase/supabase-js@2";

// ---------- configuración (variables de entorno) ----------
// Variables de entorno de las Edge Functions.
// Supabase añade solas SUPABASE_URL y las claves del proyecto; las de Stripe se ponen en
// Dashboard → Edge Functions → Secrets (nunca en el código ni en GitHub).
function pick(name: string, jsonName?: string): string {
  const direct = Deno.env.get(name);
  if (direct) return direct;
  if (jsonName) {
    const raw = Deno.env.get(jsonName);
    if (raw) {
      try {
        const obj = JSON.parse(raw);
        if (typeof obj === "string") return obj;
        if (obj && typeof obj === "object") return (obj.default ?? Object.values(obj)[0]) as string;
      } catch { return raw; }
    }
  }
  return "";
}

const SUPABASE_URL = pick("SUPABASE_URL");
const SUPABASE_ANON = pick("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
const SUPABASE_SERVICE = pick("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
const STRIPE_SECRET_KEY = pick("STRIPE_SECRET_KEY");
const STRIPE_WEBHOOK_SECRET = pick("STRIPE_WEBHOOK_SECRET");
const SITE_URL = (Deno.env.get("SITE_URL") ?? "https://treird.github.io/vinero-pagina").replace(/\/$/, "");
const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://treird.github.io,http://localhost:8000").split(",").map((s) => s.trim());

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}
// ---------------------------------------------------------

// Stripe se crea solo si hay clave: sin ella la función responde "payments_not_configured" en vez de romperse.
const stripe = STRIPE_SECRET_KEY ? new Stripe(STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() }) : null;
const SHIPPING = { it: "Spedizione", es: "Envío", en: "Shipping" } as const;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);
  if (!stripe || !SUPABASE_SERVICE) return json(req, { error: "payments_not_configured" }, 503);

  // 1. ¿Quién pide? Validamos su sesión con Supabase Auth
  const authHeader = req.headers.get("Authorization") ?? "";
  const asUser = createClient(SUPABASE_URL, SUPABASE_ANON, { global: { headers: { Authorization: authHeader } } });
  const { data: { user } } = await asUser.auth.getUser();
  if (!user) return json(req, { error: "unauthorized" }, 401);

  let body: { code?: string; lang?: string };
  try { body = await req.json(); } catch { return json(req, { error: "bad_request" }, 400); }
  const code = String(body.code ?? "").trim().toUpperCase();
  const lang = (["it", "es", "en"].includes(String(body.lang)) ? body.lang : "it") as "it" | "es" | "en";
  if (!/^SCP-[A-Z0-9]{6}$/.test(code)) return json(req, { error: "bad_request" }, 400);

  // 2. El pedido debe ser suyo y estar sin pagar
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE, { auth: { persistSession: false } });
  const { data: order } = await admin.from("orders").select("*").eq("code", code).eq("user_id", user.id).maybeSingle();
  if (!order) return json(req, { error: "not_found" }, 404);
  if (order.payment_status !== "unpaid" || order.status === "cancelled") return json(req, { error: "not_payable" }, 409);

  // 3. Líneas del pago con los precios guardados en el pedido (calculados por place_order)
  const items = (order.items as { name: string; qty: number; price: number }[]).map((i) => ({
    quantity: i.qty,
    price_data: { currency: "eur", unit_amount: Math.round(Number(i.price) * 100), product_data: { name: i.name } },
  }));
  if (Number(order.shipping) > 0) {
    items.push({ quantity: 1, price_data: { currency: "eur", unit_amount: Math.round(Number(order.shipping) * 100), product_data: { name: SHIPPING[lang] } } });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: items,
    customer_email: user.email,
    client_reference_id: order.code,
    metadata: { order_code: order.code },
    payment_intent_data: { metadata: { order_code: order.code } },
    locale: lang,
    success_url: `${SITE_URL}/${lang}/pedido.html?codigo=${order.code}&pagato=1`,
    cancel_url: `${SITE_URL}/${lang}/pedido.html?codigo=${order.code}&annullato=1`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hora
  });

  await admin.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
  return json(req, { url: session.url });
});
