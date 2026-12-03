# Configurar las cuentas de usuario (Supabase + Google)

La web ya trae la página **Il mio account** (`/it/account.html`, `/es/account.html`, `/en/account.html`)
conectada al proyecto Supabase **Scopone** (`qvrtelyfrymjwpuhldat`). Faltan estos pasos en los paneles.
Hazlos en orden.

> Datos que **nunca** van en el código, en GitHub ni en un chat: la contraseña de la base de datos,
> la clave secreta `sb_secret_…` y el *Client Secret* de Google. Solo se pegan en el panel de Supabase.

---

## 1. Crear las tablas y las reglas de seguridad (5 min)

1. Supabase → **SQL Editor** → **New query**.
2. Copia todo el contenido de [`supabase/schema.sql`](supabase/schema.sql), pégalo y pulsa **Run**.
3. Debe terminar con *Success*. Se puede volver a ejecutar sin problema si cambias algo.

Crea: `profiles`, `products`, `orders`, `experiences`, `bookings`, `club_members`, con RLS activado
y las funciones `place_order` (el precio lo calcula el servidor) y `delete_my_account` (derecho de supresión).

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

⚠️ **No actives todavía CAPTCHA** en *Attack Protection*: la web aún no envía el token y el acceso
dejaría de funcionar. Lo añadimos en un paso posterior (Cloudflare Turnstile).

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

## 5. Correos en italiano y con remitente propio (cuando se publique)

- El servidor de correo incluido en Supabase es **solo para pruebas** (envía muy pocos correos por hora).
  Para la web real: **Authentication → Emails → SMTP Settings** con un servicio como Brevo o Resend
  y una dirección de la bodega (`noreply@winescopone.com`).
- **Authentication → Emails → Templates**: traduce al italiano *Confirm signup*, *Magic Link* y *Reset Password*.

## 6. Dar acceso de bodega a una persona

En **SQL Editor**, con el email de esa persona (que antes debe haberse registrado en la web):

```sql
update public.profiles set role = 'winery'
where id = (select id from auth.users where email = 'info@winescopone.com');
```

La bodega ve todos los pedidos, reservas y socios, pero para **cambiar** cualquier estado la base de datos
le exige haber entrado con verificación en dos pasos (2FA). Que la active en *Il mio account → Sicurezza*.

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

## Pendiente
- CAPTCHA (Cloudflare Turnstile) en registro y acceso.
- Pagos reales con Stripe: el pedido pasaría a "pagado" desde un webhook (Edge Function), no desde el navegador.
- Panel de la bodega para gestionar pedidos, reservas y socios.
- Firmar los acuerdos de encargado del tratamiento (DPA) con Supabase y Google, y revisión legal de la política.
