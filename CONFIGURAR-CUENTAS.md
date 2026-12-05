# Configurar las cuentas de usuario (Supabase + Google)

La web ya trae la página **Il mio account** (`/it/account.html`, `/es/account.html`, `/en/account.html`)
conectada al proyecto Supabase **Scopone** (`qvrtelyfrymjwpuhldat`). Faltan estos pasos en los paneles.
Hazlos en orden.

> Datos que **nunca** van en el código, en GitHub ni en un chat: la contraseña de la base de datos,
> la clave secreta `sb_secret_…`, el *Client Secret* de Google, la clave secreta de Stripe (`sk_…`),
> el secreto del webhook (`whsec_…`) y la clave secreta de Turnstile. Solo se pegan en los paneles.

Para entender qué hay en la base de datos y dónde verlo: [GUIA-BASE-DE-DATOS.md](GUIA-BASE-DE-DATOS.md).

### Estado (5 de diciembre de 2026)

| Paso | Estado |
|---|---|
| 1. Tablas, reglas y funciones | Hecho y comprobado |
| 2. Direcciones de la web | Hecho |
| 3. Seguridad del acceso | Hecho (la protección contra contraseñas filtradas solo existe en el plan Pro) |
| 4. Google | Pendiente: necesita tu cuenta de Google Cloud |
| 5. Correos con diseño Scopone | Pendiente: Supabase solo deja editarlos después de conectar un remitente propio (SMTP) |
| 6. Acceso de bodega | Pendiente: cuando tengas tu usuario creado |
| 7. CAPTCHA | Pendiente: necesita tu cuenta de Cloudflare |
| 8. Stripe | Funciones `create-checkout` y `stripe-webhook` ya desplegadas, con *Verify JWT* desactivado. Responden 503 hasta que pongas los secretos de Stripe |

| Paso | Qué activa | Tiempo |
|---|---|---|
| 1 | Tablas, reglas y funciones | 5 min |
| 2–3 | Direcciones y seguridad del acceso | 5 min |
| 4 | Continuar con Google | 10 min |
| 5 | Correos con diseño Scopone en 3 idiomas | 10 min |
| 6 | Acceso de la bodega al panel | 2 min |
| 7 | CAPTCHA anti-robots (Turnstile) | 10 min |
| 8 | Pagos reales con Stripe | 20 min |

---

## 1. Crear las tablas y las reglas de seguridad (5 min)

1. Supabase → **SQL Editor** → **New query**.
2. Abre [`supabase/schema.sql`](supabase/schema.sql) en GitHub, pulsa el botón **Copy raw file**, pégalo y pulsa **Run**.
3. Debe terminar con *Success. No rows returned*. Se puede volver a ejecutar sin problema
   (por ejemplo, cuando actualicemos el archivo): solo añade lo que falta.

Crea 7 tablas (`profiles`, `products`, `orders`, `experiences`, `bookings`, `club_members`, `admin_log`),
con RLS activado, y las funciones `place_order`, `delete_my_account` y `winery_stats`.
Comprueba que está todo en **Table Editor**.

## 2. Direcciones de la web (2 min)

Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://treird.github.io/vinero-pagina/it/account.html`
- **Redirect URLs** → *Add URL*: `https://treird.github.io/vinero-pagina/**`

(Cuando la web tenga su dominio, por ejemplo `https://winescopone.com`, se añade aquí también.)

## 3. Ajustes de seguridad del acceso (3 min)

Supabase → **Authentication → Sign In / Providers → Email**:

- **Confirm email**: activado (ya lo está).
- **Secure password change**: activado.
- **Minimum password length**: `10`.
- **Password requirements**: letras y números.
- **Leaked password protection** (si tu plan lo ofrece): activado.

Supabase → **Authentication → Multi-Factor**: deja **TOTP (App Authenticator)** activado.

⚠️ **No actives todavía CAPTCHA** en *Attack Protection*: primero hay que poner la clave pública en la web
(paso 7). Si se activa antes, nadie podrá entrar.

## 4. "Continuar con Google" (10 min)

### En Google Cloud Console
1. Entra en https://console.cloud.google.com/ y crea un proyecto: **Scopone Web**.
2. Menú → **Google Auth Platform** (o *APIs y servicios → Pantalla de consentimiento OAuth*):
   - Nombre de la app: **Scopone**. Correo de asistencia: el tuyo o el de la bodega.
   - Público (*Audience*): **External**.
   - Mientras está en modo *Testing*, solo entran los correos que añadas como *Test users*:
     añade el tuyo para probar. Cuando todo funcione, pulsa **Publish app**.
   - Permisos: solo los básicos (`email`, `profile`, `openid`).
3. **Clients → Create client** (o *Credenciales → Crear credenciales → ID de cliente OAuth*):
   - Tipo: **Web application**. Nombre: `Scopone web`.
   - **Authorized JavaScript origins**: `https://treird.github.io`
   - **Authorized redirect URIs**: `https://qvrtelyfrymjwpuhldat.supabase.co/auth/v1/callback`
   - **Create** → copia el **Client ID** y el **Client Secret**.

### En Supabase
4. **Authentication → Sign In / Providers → Google** → actívalo, pega el **Client ID** y el
   **Client Secret** → **Save**.

Prueba: abre `https://treird.github.io/vinero-pagina/it/account.html` → **Continua con Google**.

## 5. Correos con diseño Scopone (italiano, español e inglés)

Las plantillas están en [`supabase/templates/`](supabase/templates/). Cada correo sale en el idioma que
el cliente eligió al registrarse (italiano si entró con Google). Los enlaces funcionan aunque el cliente
abra el correo en otro dispositivo.

**Primero el remitente propio.** Supabase solo deja editar las plantillas cuando hay un SMTP propio
conectado (ver el párrafo al final de esta sección). Mientras tanto se envían los correos estándar en inglés,
y la página de cuenta también los entiende.

Después, Supabase → **Authentication → Emails → Templates**. Para cada plantilla: pega el **asunto** y el
contenido del archivo (botón *Copy raw file* en GitHub) en *Message body* → **Save**.

| Plantilla en Supabase | Archivo | Asunto |
|---|---|---|
| Confirm signup | `confirmation.html` | Conferma il tuo account Scopone |
| Magic Link | `magic_link.html` | Il tuo link di accesso a Scopone |
| Reset Password | `recovery.html` | Scegli una nuova password per Scopone |
| Change Email Address | `email_change.html` | Conferma il nuovo indirizzo email |
| Reauthentication | `reauthentication.html` | Il tuo codice di verifica Scopone |

**Remitente propio (antes de abrir la web al público):** el correo incluido en Supabase es solo para pruebas
y envía muy pocos mensajes por hora. En **Authentication → Emails → SMTP Settings** conecta un servicio
como Brevo o Resend con una dirección de la bodega, por ejemplo `noreply@winescopone.com`
(el servicio te pedirá añadir unos registros DNS al dominio).

## 6. Dar acceso de bodega a una persona

En **SQL Editor**, con el email de esa persona (que antes debe haberse registrado en la web):

```sql
update public.profiles set role = 'winery'
where id = (select id from auth.users where email = 'info@winescopone.com');
```

La bodega ve todos los pedidos, reservas y socios, pero para **cambiar** cualquier estado la base de datos
le exige haber entrado con verificación en dos pasos (2FA). Que la active en *Il mio account → Sicurezza*.

## 7. CAPTCHA contra robots (Cloudflare Turnstile)

Protege el registro, el acceso y la recuperación de contraseña de bots y ataques de fuerza bruta.
Es gratuito y no muestra puzles a las personas normales.

1. Crea una cuenta en https://dash.cloudflare.com → **Turnstile** → **Add widget**.
   - Nombre: `Scopone`. Dominios: `treird.github.io` (y luego `winescopone.com`). Modo: **Managed**.
   - Te da una **Site Key** (pública, `0x4AAA…`) y una **Secret Key** (privada).
2. Pásame la **Site Key** (o ponla tú en `js/config.js` → `turnstileSiteKey`) y súbela a GitHub.
3. **Solo después**, en Supabase → **Authentication → Attack Protection** → activa *CAPTCHA protection*,
   proveedor **Turnstile**, y pega la **Secret Key**.

Si activas el paso 3 antes del 2, nadie podrá entrar ni registrarse.

## 8. Pagos reales con Stripe

Mientras `payments` sea `"demo"` en `js/config.js`, los pedidos se guardan pero no se cobran.

**a) Cuenta de Stripe.** Regístrate en https://dashboard.stripe.com con los datos de la bodega
(Partita IVA, IBAN). Empieza en **modo de prueba** (interruptor *Test mode*): nada se cobra de verdad.
En **Developers → API keys** copia la **Secret key** (`sk_test_…`).

**b) Desplegar las dos funciones.** Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**:

| Nombre exacto | Archivo a pegar | Ajuste |
|---|---|---|
| `create-checkout` | [`supabase/functions/create-checkout/index.ts`](supabase/functions/create-checkout/index.ts) | Dejar *Verify JWT* activado |
| `stripe-webhook` | [`supabase/functions/stripe-webhook/index.ts`](supabase/functions/stripe-webhook/index.ts) | **Desactivar** *Verify JWT* (Stripe no envía sesión de Supabase; la función comprueba la firma de Stripe) |

**c) Avisos de Stripe (webhook).** Stripe → **Developers → Webhooks** → **Add endpoint**:
- URL: `https://qvrtelyfrymjwpuhldat.supabase.co/functions/v1/stripe-webhook`
- Eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`
- Copia el **Signing secret** (`whsec_…`).

**d) Secretos.** Supabase → **Edge Functions → Secrets** → añade:

| Nombre | Valor |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_…` (luego `sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` |
| `SITE_URL` | `https://treird.github.io/vinero-pagina` |

**e) Activar en la web:** en `js/config.js` pon `payments: "stripe"` (o pídemelo) y súbelo.

**f) Probar:** compra con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
Al volver a la web el pedido pasa a **Pagato** en unos segundos, y en el panel de la bodega lo verás cobrado.
Cuando todo funcione, repite b–d con las claves *live*.

Cómo funciona por dentro: la web solo manda el código del pedido; la función `create-checkout` lee los
importes de la base de datos y crea la página de pago en Stripe. Cuando Stripe cobra, llama a
`stripe-webhook`, que comprueba la firma y que el importe coincide, y solo entonces marca el pedido como pagado.

---

## Qué protege la web

| Riesgo | Protección |
|---|---|
| Robo de contraseñas | Las guarda Supabase cifradas; con Google no hay contraseña en la web |
| Cuentas falsas | Verificación del email obligatoria; límite de intentos de Supabase (CAPTCHA más adelante) |
| Ver datos de otro cliente | RLS: cada consulta solo devuelve las filas del propio usuario |
| Pagar menos manipulando la página | `place_order()` calcula el precio en el servidor con la tabla `products` |
| Hacerse administrador | El campo `role` no se puede modificar desde la web |
| Acceso indebido al panel de la bodega | Cambios de estado solo con 2FA (`aal2`) |
| Menores comprando vino | Confirmación de 18 años en el registro, comprobada por la base de datos al comprar |
| RGPD | Descarga de datos (art. 15 y 20), borrado de cuenta (art. 17), pedidos conservados sin vínculo personal por obligación fiscal, datos alojados en la UE |
| Robots y fuerza bruta | Cloudflare Turnstile + límites de intentos de Supabase |
| Pagos falsos | Solo el webhook firmado por Stripe marca "pagado", y comprueba que el importe coincide |
| Cambios sin rastro | Cada cambio de estado queda en `admin_log` con quién y cuándo |

## Trámites legales (no son código)
- **Acuerdos de encargado del tratamiento (DPA, art. 28 RGPD):** Supabase (Dashboard → Organization →
  *Legal Documents*), Google Cloud (*Cloud Data Processing Addendum*, se acepta en la consola) y Stripe
  (incluido en sus condiciones). Guarda una copia de cada uno.
- **Registro de actividades de tratamiento** de la bodega: añadir "clientes de la tienda online", "reservas" y "club".
- **Revisión legal** de la política de privacidad y cookies (`cookie.html`) y de las condiciones de venta.
- **Venta de alcohol a distancia:** impuestos especiales (*accise*) del país de destino y verificación de edad en la entrega.
