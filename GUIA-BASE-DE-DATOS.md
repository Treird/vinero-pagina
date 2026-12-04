# Guía de la base de datos de Scopone

Esta guía explica **qué guarda la base de datos**, **cómo se relacionan las tablas** y **dónde verlo
en el panel de Supabase**. No hace falta saber programar para seguirla.

Proyecto: **Scopone** (`qvrtelyfrymjwpuhldat`) · Región: Europa · Motor: PostgreSQL.
Todo lo que se describe aquí lo crea el archivo [`supabase/schema.sql`](supabase/schema.sql).

---

## 1. El mapa en una imagen

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1 perfil por usuario"
    AUTH_USERS ||--o{ ORDERS : "hace"
    AUTH_USERS ||--o{ BOOKINGS : "reserva"
    AUTH_USERS ||--o| CLUB_MEMBERS : "se apunta"
    PRODUCTS ||..o{ ORDERS : "precios usados por place_order()"
    EXPERIENCES ||--o{ BOOKINGS : "tipo de visita"
    ORDERS ||..o{ ADMIN_LOG : "cambios registrados"
    BOOKINGS ||..o{ ADMIN_LOG : "cambios registrados"
    CLUB_MEMBERS ||..o{ ADMIN_LOG : "cambios registrados"

    AUTH_USERS {
        uuid id PK "lo gestiona Supabase"
        text email
    }
    PROFILES {
        uuid id PK
        text email
        text full_name
        text phone
        text street
        text city
        text zip
        text country
        text lang
        timestamptz age_confirmed_at
        bool marketing_opt_in
        text role "customer | winery"
    }
    PRODUCTS {
        text id PK
        text name
        numeric price
        bool active
    }
    ORDERS {
        uuid id PK
        text code "SCP-XXXXXX"
        uuid user_id FK
        text customer_email
        text status
        text payment_status
        jsonb items
        numeric total
        text tracking_url
    }
    EXPERIENCES {
        text id PK
        numeric price
        int minutes
    }
    BOOKINGS {
        uuid id PK
        text code "VIS-XXXXX"
        uuid user_id FK
        text experience FK
        date visit_date
        text visit_time
        int people
        numeric total
        text status
    }
    CLUB_MEMBERS {
        uuid user_id PK
        text tier "t1 | t2 | t3"
        text status
        text customer_email
    }
    ADMIN_LOG {
        bigint id PK
        timestamptz at
        text actor_email
        text entity
        text field
        text old_value
        text new_value
    }
```

(GitHub dibuja este diagrama automáticamente. También está como imagen en [`docs/diagrama-base-de-datos.png`](docs/diagrama-base-de-datos.png).)

## 2. Las tablas, una por una

| Tabla | Qué guarda | Quién la escribe | Quién la lee |
|---|---|---|---|
| `auth.users` | Las cuentas: email, contraseña cifrada, inicio con Google, 2FA | Supabase Auth | Solo Supabase (no es pública) |
| `profiles` | Nombre, teléfono, dirección, idioma, edad confirmada, newsletter, **rol** | Se crea sola al registrarse; el cliente edita sus datos | El propio cliente y la bodega |
| `products` | Catálogo con el **precio oficial** de cada vino | Tú desde el panel | Todo el mundo |
| `orders` | Pedidos: código, productos, total, envío, estado, pago | Solo la función `place_order()` | El cliente (los suyos) y la bodega |
| `experiences` | Tipos de visita y precio por persona | Tú desde el panel | Todo el mundo |
| `bookings` | Reservas de visitas: día, hora, personas, idioma | El cliente (precio y estado los pone el servidor) | El cliente (las suyas) y la bodega |
| `club_members` | Socios del club y su nivel | El cliente elige nivel; la bodega lo activa | El cliente (el suyo) y la bodega |
| `admin_log` | Historial de cambios de estado: quién, cuándo, de qué a qué | Automático (triggers) | Solo la bodega |

### Los estados

- **Pedido** (`orders.status`): `received` recibido → `preparing` en preparación → `shipped` enviado → `delivered` entregado (o `cancelled`).
- **Pago** (`orders.payment_status`): `unpaid` → `paid` (solo lo pone el webhook de Stripe) → `refunded` si se devuelve.
- **Visita** (`bookings.status`): `requested` solicitada → `confirmed` confirmada (o `cancelled`).
- **Club** (`club_members.status`): `pending` pendiente → `active` activo (o `cancelled`).

## 3. Las funciones (la "lógica" que vive en la base de datos)

| Función | Para qué sirve |
|---|---|
| `place_order(items, envío)` | Crea un pedido. Ignora cualquier precio que mande el navegador y usa los de `products`. Exige sesión y edad confirmada. |
| `delete_my_account()` | Derecho de supresión (art. 17 RGPD): borra la cuenta, el perfil, las visitas y el club; los pedidos quedan sin datos personales por obligación fiscal. |
| `winery_stats()` | Números del panel de la bodega (pedidos por preparar, cobrado este mes…). Solo para la bodega. |
| `is_winery()` / `has_mfa()` | Comprobaciones que usan las reglas: ¿es de la bodega? ¿entró con 2FA? |
| `handle_new_user()` | Al registrarse alguien, crea su fila en `profiles`. |
| `bookings_set_price()`, `club_guard()`, `log_status_change()` | Ponen el precio de la visita, impiden que un cliente se active solo en el club y anotan cada cambio en `admin_log`. |

## 4. Las reglas de seguridad (RLS) en palabras

RLS (*Row Level Security*) significa que **cada consulta se filtra fila a fila** según quién la hace.
Aunque alguien copie la clave pública de la web, solo ve lo que estas reglas permiten:

- Un cliente solo ve **sus** pedidos, reservas, socio del club y perfil.
- Nadie puede escribir directamente en `orders`: solo a través de `place_order()`.
- Un cliente **no puede** cambiar su rol, su estado de pago ni activarse en el club.
- La bodega ve todo, pero **para cambiar** un estado necesita haber entrado con 2FA.
- `admin_log` solo lo ve la bodega y nadie puede editarlo desde la web.

---

## 5. Dónde verlo en el panel de Supabase

Entra en https://supabase.com/dashboard y abre el proyecto **Scopone**. En el menú de la izquierda:

| Quiero ver… | Ve a… | Qué encontrarás |
|---|---|---|
| Las tablas y sus datos, como una hoja de cálculo | **Table Editor** | Elige la tabla a la izquierda (`orders`, `profiles`…). Puedes filtrar, ordenar y editar celdas. |
| El mapa de tablas | **Database → Schema Visualizer** | El mismo diagrama de arriba, generado por Supabase. |
| Las reglas de seguridad | **Authentication → Policies** (o **Database → Policies**) | Cada tabla con su candado "RLS enabled" y sus reglas en español ("orders: ver los propios"…). |
| Las funciones | **Database → Functions** | `place_order`, `winery_stats`, etc. Al abrir una ves su código. |
| Los triggers | **Database → Triggers** | Los automatismos: crear perfil, poner precio, anotar cambios. |
| Los usuarios registrados | **Authentication → Users** | Email, proveedor (email o Google), último acceso, si tiene 2FA. Desde aquí puedes borrar o bloquear. |
| Ejecutar consultas | **SQL Editor** | Pega una consulta y pulsa **Run** (ver ejemplos abajo). |
| Las funciones de pago | **Edge Functions** | `create-checkout` y `stripe-webhook`, con sus registros (*Logs*). |
| Errores y actividad | **Logs** (Postgres, Auth, Edge Functions) | Qué ha pasado y cuándo, útil si algo falla. |
| Copias de seguridad | **Database → Backups** | Copias diarias (en el plan Pro). |

> Consejo: en **Table Editor** los cambios se guardan al momento y **saltan las reglas RLS**
> (entras como administrador). Úsalo para mirar; para gestionar pedidos usa mejor el panel de la bodega
> de la web, que deja todo anotado en `admin_log`.

## 6. Consultas útiles para el SQL Editor

Solo leen, no cambian nada:

```sql
-- Últimos 20 pedidos con su estado y pago
select code, created_at, ship_name, customer_email, status, payment_status, total
from orders order by created_at desc limit 20;

-- Ventas cobradas por mes
select date_trunc('month', paid_at) as mes, count(*) as pedidos, sum(total) as cobrado
from orders where payment_status = 'paid' group by 1 order by 1 desc;

-- Vinos más vendidos
select item->>'name' as vino, sum((item->>'qty')::int) as botellas
from orders, jsonb_array_elements(items) item
where status <> 'cancelled' group by 1 order by 2 desc;

-- Visitas de los próximos 14 días
select visit_date, visit_time, experience, people, status, customer_email
from bookings where visit_date between current_date and current_date + 14 order by 1, 2;

-- Socios del club por nivel y estado
select tier, status, count(*) from club_members group by 1, 2 order by 1, 2;

-- Clientes que aceptaron recibir novedades
select full_name, email, lang from profiles where marketing_opt_in order by created_at desc;

-- Quién cambió qué en los últimos 7 días
select at, actor_email, entity, entity_ref, field, old_value, new_value
from admin_log where at > now() - interval '7 days' order by at desc;
```

Para **cambiar un precio** (y que la web y la base de datos coincidan, cámbialo también en `js/data.js`):

```sql
update products set price = 60 where id = 'brunello-2018';
```

---

## 7. Glosario rápido

- **Tabla**: como una hoja de Excel; cada fila es un registro (un pedido, un cliente).
- **uuid**: identificador único largo que Supabase da a cada usuario o pedido.
- **jsonb**: una celda que guarda una lista con estructura (los productos de un pedido).
- **Trigger**: un automatismo que se ejecuta solo cuando pasa algo (alguien se registra, cambia un estado).
- **RLS / policy**: regla que decide qué filas puede ver o cambiar cada persona.
- **Edge Function**: un pequeño programa que vive en Supabase y puede usar claves secretas (Stripe) sin que lleguen al navegador.
- **Clave publicable**: la que va en la web; no da acceso a nada sin las reglas RLS.
- **Clave secreta / service role**: salta todas las reglas; solo para las Edge Functions, nunca en la web.
