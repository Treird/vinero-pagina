// stripe-webhook: Stripe avisa aquí cuando un pago se completa o se reembolsa.
// Se comprueba la firma de Stripe, y el pedido solo pasa a "pagado" si el importe coincide.
// Al desplegarla, desactiva "Enforce JWT verification" (Stripe no envía sesión de Supabase).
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

// Stripe y el cliente de servicio se crean solo si hay claves: sin ellas responde 503 en vez de romperse.
const ready = Boolean(STRIPE_SECRET_KEY && STRIPE_WEBHOOK_SECRET && SUPABASE_SERVICE);
const stripe = ready ? new Stripe(STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() }) : null!;
const crypto = Stripe.createSubtleCryptoProvider();
const admin = ready ? createClient(SUPABASE_URL, SUPABASE_SERVICE, { auth: { persistSession: false } }) : null!;

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  if (!ready) return new Response("payments not configured", { status: 503 });
  const signature = req.headers.get("stripe-signature");
  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(payload, signature ?? "", STRIPE_WEBHOOK_SECRET, undefined, crypto);
  } catch (err) {
    console.error("firma no válida", (err as Error).message);
    return new Response("invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        const code = s.metadata?.order_code;
        if (!code || s.payment_status !== "paid") break;
        const { data: order } = await admin.from("orders").select("id,total,payment_status").eq("code", code).maybeSingle();
        if (!order || order.payment_status !== "unpaid") break;
        if (s.amount_total !== Math.round(Number(order.total) * 100) || s.currency !== "eur") {
          console.error("importe distinto", code, s.amount_total, order.total);
          break;
        }
        await admin.from("orders").update({ payment_status: "paid", paid_at: new Date().toISOString(), stripe_session_id: s.id }).eq("id", order.id);
        break;
      }
      case "charge.refunded": {
        const ch = event.data.object as Stripe.Charge;
        if (!ch.refunded || !ch.payment_intent) break;
        const pi = await stripe.paymentIntents.retrieve(String(ch.payment_intent));
        const code = pi.metadata?.order_code;
        if (code) await admin.from("orders").update({ payment_status: "refunded" }).eq("code", code);
        break;
      }
    }
  } catch (err) {
    console.error("error procesando", event.type, (err as Error).message);
    return new Response("error", { status: 500 }); // Stripe reintentará
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
