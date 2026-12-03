-- =========================================================
-- SCOPONE · esquema de base de datos (Supabase / Postgres)
-- Cómo usarlo: Supabase → SQL Editor → New query → pegar todo → Run.
-- Se puede ejecutar más de una vez (crea lo que falta).
--
-- Principios de seguridad:
--  · RLS activado en todas las tablas: cada cliente solo ve lo suyo.
--  · Los clientes NO escriben precios: los pedidos se crean con la
--    función place_order(), que calcula el total en el servidor.
--  · El rol "winery" (la bodega) gestiona pedidos, reservas y socios,
--    y para cambiar datos se le exige doble factor (aal2).
--  · Los pedidos se conservan si el cliente borra su cuenta
--    (obligación fiscal), pero quedan desvinculados de él.
-- =========================================================

-- ---------- Perfiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (char_length(phone) <= 40),
  street text check (char_length(street) <= 200),
  city text check (char_length(city) <= 100),
  zip text check (char_length(zip) <= 20),
  country text check (char_length(country) <= 60),
  lang text not null default 'it' check (lang in ('it', 'es', 'en')),
  age_confirmed_at timestamptz,
  marketing_opt_in boolean not null default false,
  role text not null default 'customer' check (role in ('customer', 'winery')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ¿Es el usuario actual de la bodega? (security definer: lee profiles sin pasar por RLS)
create or replace function public.is_winery()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'winery');
$$;
-- ¿Ha entrado con doble factor?
create or replace function public.has_mfa()
returns boolean language sql stable as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

drop policy if exists "profiles: ver el propio" on public.profiles;
create policy "profiles: ver el propio" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_winery());
drop policy if exists "profiles: editar el propio" on public.profiles;
create policy "profiles: editar el propio" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Al registrarse, se crea su perfil con los datos del formulario o de Google
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, lang, age_confirmed_at, marketing_opt_in)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 120),
    case when new.raw_user_meta_data ->> 'lang' in ('it', 'es', 'en') then new.raw_user_meta_data ->> 'lang' else 'it' end,
    case when new.raw_user_meta_data ->> 'age_ok' = 'true' then now() end,
    coalesce((new.raw_user_meta_data ->> 'marketing')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- ---------- Productos (precios de referencia del servidor) ----------
create table if not exists public.products (
  id text primary key,
  name text not null,
  price numeric(10, 2) not null check (price >= 0),
  active boolean not null default true
);
alter table public.products enable row level security;
drop policy if exists "products: lectura pública" on public.products;
create policy "products: lectura pública" on public.products for select to anon, authenticated using (true);
-- PRECIOS PROVISIONALES: deben coincidir con js/data.js y confirmarse con la bodega
insert into public.products (id, name, price) values
  ('brunello-2018', 'Brunello di Montalcino 2018', 58),
  ('brunello-2019', 'Brunello di Montalcino 2019', 62),
  ('rosso-montalcino', 'Rosso di Montalcino 2021', 24),
  ('rimani-2021', 'Rimani Toscana IGT 2021', 32),
  ('cassetta-degustazione', 'Cassetta degustazione (3 bottiglie)', 105)
on conflict (id) do update set name = excluded.name, price = excluded.price;

-- ---------- Pedidos ----------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'received' check (status in ('received', 'preparing', 'shipped', 'delivered', 'cancelled')),
  items jsonb not null,
  subtotal numeric(10, 2) not null,
  shipping numeric(10, 2) not null,
  total numeric(10, 2) not null,
  ship_name text, ship_phone text, ship_street text, ship_city text, ship_zip text, ship_country text,
  notes text check (char_length(notes) <= 500),
  tracking_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders enable row level security;
drop policy if exists "orders: ver los propios" on public.orders;
create policy "orders: ver los propios" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_winery());
drop policy if exists "orders: la bodega cambia el estado" on public.orders;
create policy "orders: la bodega cambia el estado" on public.orders for update to authenticated
  using (public.is_winery() and public.has_mfa()) with check (public.is_winery() and public.has_mfa());
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- Crear un pedido: el total lo calcula el servidor con los precios de "products"
create or replace function public.place_order(p_items jsonb, p_ship jsonb)
returns table (code text, total numeric) language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_items jsonb := '[]'::jsonb;
  v_sub numeric(10, 2) := 0;
  v_ship numeric(10, 2);
  v_code text;
  r record;
begin
  if v_uid is null then raise exception 'login required'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and age_confirmed_at is not null) then
    raise exception 'age confirmation required';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then
    raise exception 'invalid items';
  end if;
  for r in
    select p.id, p.name, p.price, least(greatest((i ->> 'qty')::int, 1), 24) as qty
    from jsonb_array_elements(p_items) i join public.products p on p.id = i ->> 'id' and p.active
  loop
    v_items := v_items || jsonb_build_object('id', r.id, 'name', r.name, 'qty', r.qty, 'price', r.price);
    v_sub := v_sub + r.price * r.qty;
  end loop;
  if jsonb_array_length(v_items) = 0 then raise exception 'invalid items'; end if;
  v_ship := case when v_sub >= 150 then 0 else 12 end;
  v_code := 'SCP-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.orders (code, user_id, items, subtotal, shipping, total,
    ship_name, ship_phone, ship_street, ship_city, ship_zip, ship_country, notes)
  values (v_code, v_uid, v_items, v_sub, v_ship, v_sub + v_ship,
    left(p_ship ->> 'name', 120), left(p_ship ->> 'phone', 40), left(p_ship ->> 'street', 200),
    left(p_ship ->> 'city', 100), left(p_ship ->> 'zip', 20), left(p_ship ->> 'country', 60), left(p_ship ->> 'notes', 500));
  return query select v_code, v_sub + v_ship;
end $$;

-- ---------- Visitas ----------
create table if not exists public.experiences (
  id text primary key,
  price numeric(10, 2),            -- null = presupuesto a medida
  minutes int not null
);
alter table public.experiences enable row level security;
drop policy if exists "experiences: lectura pública" on public.experiences;
create policy "experiences: lectura pública" on public.experiences for select to anon, authenticated using (true);
insert into public.experiences (id, price, minutes) values ('visita', 35, 90), ('brunello', 50, 75), ('gruppi', null, 120)
on conflict (id) do update set price = excluded.price, minutes = excluded.minutes;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default ('VIS-' || upper(substr(md5(gen_random_uuid()::text), 1, 5))),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  experience text not null references public.experiences (id),
  visit_date date not null check (visit_date > current_date),
  visit_time text not null check (visit_time in ('10:30', '12:30', '15:00', '17:00')),
  people int not null check (people between 1 and 6),
  lang text not null default 'Italiano' check (lang in ('Italiano', 'English', 'Français')),
  total numeric(10, 2),
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);
alter table public.bookings enable row level security;
drop policy if exists "bookings: ver las propias" on public.bookings;
create policy "bookings: ver las propias" on public.bookings for select to authenticated
  using (user_id = auth.uid() or public.is_winery());
drop policy if exists "bookings: crear las propias" on public.bookings;
create policy "bookings: crear las propias" on public.bookings for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "bookings: la bodega gestiona" on public.bookings;
create policy "bookings: la bodega gestiona" on public.bookings for update to authenticated
  using (public.is_winery() and public.has_mfa()) with check (public.is_winery() and public.has_mfa());

-- El precio y el estado inicial los pone el servidor, no el navegador
create or replace function public.bookings_set_price()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select e.price * new.people into new.total from public.experiences e where e.id = new.experience;
  new.status := 'requested';
  return new;
end $$;
drop trigger if exists bookings_price on public.bookings;
create trigger bookings_price before insert on public.bookings for each row execute function public.bookings_set_price();

-- ---------- Club Amici di Scopone ----------
create table if not exists public.club_members (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  tier text not null check (tier in ('t1', 't2', 't3')),
  status text not null default 'pending' check (status in ('pending', 'active', 'cancelled')),
  created_at timestamptz not null default now()
);
alter table public.club_members enable row level security;
drop policy if exists "club: ver el propio" on public.club_members;
create policy "club: ver el propio" on public.club_members for select to authenticated
  using (user_id = auth.uid() or public.is_winery());
drop policy if exists "club: apuntarse" on public.club_members;
create policy "club: apuntarse" on public.club_members for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "club: cambiar nivel" on public.club_members;
create policy "club: cambiar nivel" on public.club_members for update to authenticated
  using (user_id = auth.uid() or (public.is_winery() and public.has_mfa()))
  with check (user_id = auth.uid() or (public.is_winery() and public.has_mfa()));

-- ---------- Borrar mi cuenta (derecho de supresión, art. 17 RGPD) ----------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  -- los pedidos se conservan por obligación fiscal, sin vínculo con la persona
  update public.orders set user_id = null where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- Permisos (la opción "Grant API access automatically" está desactivada) ----------
revoke all on public.profiles, public.products, public.orders, public.experiences, public.bookings, public.club_members from anon, authenticated;
grant select on public.products, public.experiences to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, street, city, zip, country, lang, marketing_opt_in, age_confirmed_at) on public.profiles to authenticated;
grant select on public.orders to authenticated;
grant update (status, tracking_url) on public.orders to authenticated;
grant select, insert on public.bookings to authenticated;
grant update (status) on public.bookings to authenticated;
grant select on public.club_members to authenticated;
grant insert (tier) on public.club_members to authenticated;
grant update (tier, status) on public.club_members to authenticated;

revoke all on function public.place_order(jsonb, jsonb), public.delete_my_account(), public.is_winery(), public.has_mfa() from public, anon;
grant execute on function public.place_order(jsonb, jsonb), public.delete_my_account(), public.is_winery(), public.has_mfa() to authenticated;
revoke all on function public.handle_new_user(), public.bookings_set_price() from public, anon, authenticated;

-- Un cliente no puede cambiar su propio "status" del club: solo la bodega
create or replace function public.club_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_winery() and public.has_mfa()) then
    if tg_op = 'INSERT' then new.status := 'pending';
    else new.status := old.status; end if;
  end if;
  return new;
end $$;
drop trigger if exists club_guard on public.club_members;
create trigger club_guard before insert or update on public.club_members for each row execute function public.club_guard();
revoke all on function public.club_guard() from public, anon, authenticated;

-- Para dar rol de bodega a una persona (ejecutar a mano, con su email):
-- update public.profiles set role = 'winery' where id = (select id from auth.users where email = 'info@winescopone.com');
