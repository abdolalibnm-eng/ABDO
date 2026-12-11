-- =============================================================================
-- ZAZA SHOP: database schema for Supabase (Postgres + Auth + Storage)
--
-- Hosted project: paste this file into the SQL editor and run it, then run seed.sql.
-- Local (Supabase CLI): `npx supabase db reset` runs this file and seed.sql.
--
-- The file is idempotent where Postgres allows it (create ... if not exists /
-- create or replace / drop policy if exists), so it can be re-run safely.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- -----------------------------------------------------------------------------
-- profiles: one row per auth user (created by trigger on auth.users)
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 80),
  phone       text not null default '' check (phone = '' or phone ~ '^\+212[67][0-9]{8}$'),
  email       text not null default '',
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_email_idx on public.profiles (lower(email));
-- Exactly one owner account may hold the admin role.
create unique index if not exists profiles_single_admin_idx on public.profiles (role) where role = 'admin';

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- SECURITY DEFINER so RLS policies can call it without recursing into profiles' own policies.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- A customer may edit their own profile, but never their role, and never the
-- email column directly: email changes go through Supabase Auth (which sends a
-- confirmation link) and are copied here by handle_user_email_change().
-- Requests without a user (SQL editor, service role, the Auth server) are not restricted.
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception 'Only admins can change roles' using errcode = '42501';
  end if;
  if new.email is distinct from old.email then
    raise exception 'Change your email through account settings' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Create the profile when someone signs up (email/password or Google).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_phone text := coalesce(new.raw_user_meta_data ->> 'phone', '');
begin
  if v_phone !~ '^\+212[67][0-9]{8}$' then v_phone := ''; end if;
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80),
    v_phone,
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync when the user changes their email in Auth.
create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- addresses: saved delivery addresses (many per customer, one default)
-- -----------------------------------------------------------------------------

create table if not exists public.addresses (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  label           text not null default '' check (char_length(label) <= 40),
  city            text not null check (char_length(city) between 1 and 60),
  neighborhood    text not null default '' check (char_length(neighborhood) <= 80),
  street          text not null check (char_length(street) between 3 and 200),
  building        text not null default '' check (char_length(building) <= 80),
  landmark        text not null default '' check (char_length(landmark) <= 120),
  delivery_notes  text not null default '' check (char_length(delivery_notes) <= 300),
  is_default      boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists addresses_user_idx on public.addresses (user_id);
-- At most one default address per customer.
create unique index if not exists addresses_one_default_idx on public.addresses (user_id) where is_default;

drop trigger if exists addresses_updated_at on public.addresses;
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.set_updated_at();

-- Makes one address the default and clears the flag on the others, atomically.
create or replace function public.set_default_address(p_address_id uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update public.addresses set is_default = false where user_id = auth.uid() and is_default and id <> p_address_id;
  update public.addresses set is_default = true where id = p_address_id and user_id = auth.uid();
end $$;

-- -----------------------------------------------------------------------------
-- products + product_images
-- -----------------------------------------------------------------------------

create table if not exists public.products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name              jsonb not null check (name ? 'en' and name ? 'ar'),
  description       jsonb not null check (description ? 'en' and description ? 'ar'),
  fabric            jsonb not null check (fabric ? 'en' and fabric ? 'ar'),
  fit               jsonb not null check (fit ? 'en' and fit ? 'ar'),
  care              jsonb not null check (care ? 'en' and care ? 'ar'),
  category          text not null check (category in ('tops', 'bottoms', 'outerwear', 'accessories')),
  price             integer not null check (price > 0),
  compare_at_price  integer check (compare_at_price is null or compare_at_price > price),
  -- One column per size so stock can be checked and decremented atomically.
  stock_s           integer not null default 0 check (stock_s >= 0),
  stock_m           integer not null default 0 check (stock_m >= 0),
  stock_l           integer not null default 0 check (stock_l >= 0),
  stock_xl          integer not null default 0 check (stock_xl >= 0),
  is_active         boolean not null default true,
  is_featured       boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists products_active_created_idx on public.products (is_active, created_at desc);
create index if not exists products_category_idx on public.products (category);
create index if not exists products_featured_idx on public.products (is_featured) where is_featured;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.product_images (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  url           text not null,
  -- Path inside the "product-images" bucket when the image was uploaded; null for external URLs.
  storage_path  text,
  position      integer not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists product_images_product_idx on public.product_images (product_id, position);

-- Price change history (written by a trigger; admins read it).
create table if not exists public.product_price_history (
  id                    bigint generated always as identity primary key,
  product_id            uuid not null references public.products (id) on delete cascade,
  old_price             integer not null,
  new_price             integer not null,
  old_compare_at_price  integer,
  new_compare_at_price  integer,
  changed_by            uuid references public.profiles (id) on delete set null,
  changed_at            timestamptz not null default now()
);

create index if not exists product_price_history_product_idx
  on public.product_price_history (product_id, changed_at desc);

create or replace function public.log_price_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.price is distinct from old.price or new.compare_at_price is distinct from old.compare_at_price then
    insert into public.product_price_history
      (product_id, old_price, new_price, old_compare_at_price, new_compare_at_price, changed_by)
    values (new.id, old.price, new.price, old.compare_at_price, new.compare_at_price, auth.uid());
  end if;
  return new;
end $$;

drop trigger if exists products_price_history on public.products;
create trigger products_price_history after update of price, compare_at_price on public.products
  for each row execute function public.log_price_change();

-- -----------------------------------------------------------------------------
-- store_settings: one row the owner edits from /zaza-control/settings
-- -----------------------------------------------------------------------------

create table if not exists public.store_settings (
  id                       smallint primary key default 1 check (id = 1),
  -- International format, digits only (e.g. 212646104559).
  whatsapp_number          text not null default '212646104559' check (whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
  announcement             jsonb not null default '{"en": "", "ar": ""}'::jsonb
                             check (announcement ? 'en' and announcement ? 'ar'),
  delivery_fee             integer not null default 0 check (delivery_fee between 0 and 10000),
  -- Orders at or above this amount (after discount) ship free; null = never free.
  free_delivery_threshold  integer check (free_delivery_threshold is null or free_delivery_threshold > 0),
  -- Bumped whenever the catalog changes, so open storefronts reload instantly (Realtime).
  catalog_version          timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

drop trigger if exists store_settings_updated_at on public.store_settings;
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

-- Any admin change to products or images bumps catalog_version.
-- place_order() sets zaza.skip_catalog_bump so checkouts don't contend on this row.
create or replace function public.bump_catalog_version()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('zaza.skip_catalog_bump', true), '') <> 'on' then
    update public.store_settings set catalog_version = now() where id = 1;
  end if;
  return null;
end $$;

drop trigger if exists products_bump_catalog on public.products;
create trigger products_bump_catalog after insert or update or delete on public.products
  for each statement execute function public.bump_catalog_version();
drop trigger if exists product_images_bump_catalog on public.product_images;
create trigger product_images_bump_catalog after insert or update or delete on public.product_images
  for each statement execute function public.bump_catalog_version();

-- -----------------------------------------------------------------------------
-- discount_codes
-- -----------------------------------------------------------------------------

create table if not exists public.discount_codes (
  code         text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  type         text not null check (type in ('percent', 'fixed')),
  value        integer not null check (value > 0),
  min_order    integer check (min_order is null or min_order > 0),
  is_active    boolean not null default true,
  usage_count  integer not null default 0 check (usage_count >= 0),
  created_at   timestamptz not null default now(),
  constraint discount_percent_range check (type <> 'percent' or value <= 100)
);

-- -----------------------------------------------------------------------------
-- orders + order_items
-- -----------------------------------------------------------------------------

create table if not exists public.orders (
  id              text primary key check (id ~ '^ZZ-[0-9]{6}-[A-Z0-9]{4}$'),
  user_id         uuid references public.profiles (id) on delete set null,
  status          text not null default 'pending'
                    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  subtotal        integer not null check (subtotal >= 0),
  discount        integer not null default 0 check (discount >= 0),
  delivery_fee    integer not null default 0 check (delivery_fee >= 0),
  total           integer not null check (total >= 0),
  -- Kept as text (no FK) so the order keeps its label if the code is later deleted.
  discount_code   text,
  customer_name   text not null,
  customer_phone  text not null,
  customer_email  text not null default '',
  city            text not null,
  address         text not null,
  notes           text not null default '',
  locale          text not null default 'en' check (locale in ('en', 'ar')),
  payment_method  text not null default 'cod' check (payment_method = 'cod'),
  -- Secret that lets a guest open their own receipt (/order/<id>?t=<token>).
  access_token    uuid not null default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Columns added after the first release (no-ops on a fresh install).
alter table public.orders add column if not exists delivery_fee integer not null default 0 check (delivery_fee >= 0);

create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_phone_idx on public.orders (customer_phone);
create index if not exists orders_email_idx on public.orders (lower(customer_email));

drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id            bigint generated always as identity primary key,
  order_id      text not null references public.orders (id) on delete cascade,
  -- Snapshot fields below survive product edits/deletion; the FK is informational.
  product_id    uuid references public.products (id) on delete set null,
  product_slug  text not null,
  product_name  jsonb not null,
  image_url     text not null default '',
  size          text not null check (size in ('S', 'M', 'L', 'XL')),
  unit_price    integer not null check (unit_price >= 0),
  quantity      integer not null check (quantity > 0),
  created_at    timestamptz not null default now()
);

create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- -----------------------------------------------------------------------------
-- cart_items (account cart, merged with the guest cart on login) + wishlist_items
-- -----------------------------------------------------------------------------

create table if not exists public.cart_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  size        text not null check (size in ('S', 'M', 'L', 'XL')),
  quantity    integer not null check (quantity between 1 and 99),
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id, size)
);

create table if not exists public.wishlist_items (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

create index if not exists wishlist_product_idx on public.wishlist_items (product_id);

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.profiles        enable row level security;
alter table public.addresses       enable row level security;
alter table public.products        enable row level security;
alter table public.product_images  enable row level security;
alter table public.discount_codes  enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;
alter table public.cart_items      enable row level security;
alter table public.wishlist_items  enable row level security;
alter table public.store_settings  enable row level security;
alter table public.product_price_history enable row level security;

-- profiles: own row (read/update); admins read all.
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- addresses: customers manage their own; admins can read all (customer detail page).
drop policy if exists "addresses: read own" on public.addresses;
create policy "addresses: read own" on public.addresses for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "addresses: insert own" on public.addresses;
create policy "addresses: insert own" on public.addresses for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "addresses: update own" on public.addresses;
create policy "addresses: update own" on public.addresses for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "addresses: delete own" on public.addresses;
create policy "addresses: delete own" on public.addresses for delete to authenticated
  using (user_id = auth.uid());

-- products: anyone reads active products; admins read everything and write.
drop policy if exists "products: read active" on public.products;
create policy "products: read active" on public.products for select to anon, authenticated
  using (is_active or public.is_admin());
-- store_settings: public read (the storefront needs them), admin update.
drop policy if exists "settings: read" on public.store_settings;
create policy "settings: read" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "settings: admin update" on public.store_settings;
create policy "settings: admin update" on public.store_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- price history: admins read; rows are only written by the trigger.
drop policy if exists "price history: admin read" on public.product_price_history;
create policy "price history: admin read" on public.product_price_history for select to authenticated
  using (public.is_admin());

drop policy if exists "products: admin insert" on public.products;
create policy "products: admin insert" on public.products for insert to authenticated
  with check (public.is_admin());
drop policy if exists "products: admin update" on public.products;
create policy "products: admin update" on public.products for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "products: admin delete" on public.products;
create policy "products: admin delete" on public.products for delete to authenticated
  using (public.is_admin());

-- product_images follow their product's visibility.
drop policy if exists "product_images: read" on public.product_images;
create policy "product_images: read" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_active or public.is_admin())));
drop policy if exists "product_images: admin write" on public.product_images;
create policy "product_images: admin write" on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- discount_codes: admins only. Shoppers check a code through lookup_discount().
drop policy if exists "discounts: admin all" on public.discount_codes;
create policy "discounts: admin all" on public.discount_codes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- orders: customers read their own; admins read and update any order.
-- Orders are only created through place_order(); status changes through the RPCs below.
drop policy if exists "orders: read own" on public.orders;
create policy "orders: read own" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "orders: admin update" on public.orders;
create policy "orders: admin update" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items: read own" on public.order_items;
create policy "order_items: read own" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- cart + wishlist: own rows only.
drop policy if exists "cart: own" on public.cart_items;
create policy "cart: own" on public.cart_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "wishlist: own" on public.wishlist_items;
create policy "wishlist: own" on public.wishlist_items for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Table privileges (RLS still applies on top of these).
revoke all on public.discount_codes from anon;
revoke insert, update, delete on public.orders, public.order_items from anon;
revoke insert, delete on public.orders, public.order_items from authenticated;

-- =============================================================================
-- RPC functions
-- =============================================================================

-- Discount lookup for shoppers: returns one code's terms only if you already know it.
create or replace function public.lookup_discount(p_code text)
returns table (code text, type text, value integer, min_order integer, is_active boolean)
language sql stable security definer set search_path = public as $$
  select d.code, d.type, d.value, d.min_order, d.is_active
  from public.discount_codes d
  where d.code = upper(trim(p_code));
$$;

-- -----------------------------------------------------------------------------
-- place_order: the ONLY way to create an order.
--
-- Runs in one transaction. Product rows are locked with SELECT ... FOR UPDATE
-- (in a fixed order to avoid deadlocks), so two customers buying the last unit
-- at the same time are serialised: the second one sees stock = 0 and gets an
-- "unavailable" issue instead of an order. Prices and discounts are computed
-- here from the database, never trusted from the client.
--
-- p_items:    [{ "product_id": uuid, "size": "S|M|L|XL", "quantity": int }, ...]
-- p_customer: { "full_name", "phone", "email", "city", "address", "notes" }
-- Returns:    { "ok": true, "order_id", "access_token" }
--          or { "ok": false, "issues": [{ product_id, size, quantity, available, reason }] }
-- -----------------------------------------------------------------------------
create or replace function public.place_order(
  p_items jsonb,
  p_customer jsonb,
  p_discount_code text default null,
  p_locale text default 'en'
)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_line          record;
  v_product       record;
  v_available     integer;
  v_issues        jsonb := '[]'::jsonb;
  v_subtotal      integer := 0;
  v_discount      integer := 0;
  v_fee           integer := 0;
  v_settings      public.store_settings%rowtype;
  v_code          public.discount_codes%rowtype;
  v_code_applied  text := null;
  v_order_id      text;
  v_token         uuid;
  v_alphabet      constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_suffix        text;
  v_name          text := trim(coalesce(p_customer ->> 'full_name', ''));
  v_phone         text := regexp_replace(coalesce(p_customer ->> 'phone', ''), '[\s.\-()]', '', 'g');
  v_email         text := lower(trim(coalesce(p_customer ->> 'email', '')));
  v_city          text := trim(coalesce(p_customer ->> 'city', ''));
  v_address       text := trim(coalesce(p_customer ->> 'address', ''));
  v_notes         text := trim(coalesce(p_customer ->> 'notes', ''));
  v_i             integer;
begin
  -- Input validation ---------------------------------------------------------
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'too_many_items' using errcode = '22023';
  end if;
  if char_length(v_name) < 3 or char_length(v_name) > 80 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  -- Normalise Moroccan mobile numbers to +212XXXXXXXXX.
  if v_phone ~ '^0[67][0-9]{8}$' then
    v_phone := '+212' || substr(v_phone, 2);
  elsif v_phone ~ '^00212[67][0-9]{8}$' then
    v_phone := '+' || substr(v_phone, 3);
  end if;
  if v_phone !~ '^\+212[67][0-9]{8}$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;
  if v_email <> '' and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  if char_length(v_city) < 2 or char_length(v_city) > 60 then
    raise exception 'invalid_city' using errcode = '22023';
  end if;
  if char_length(v_address) < 8 or char_length(v_address) > 400 then
    raise exception 'invalid_address' using errcode = '22023';
  end if;
  if char_length(v_notes) > 800 then
    raise exception 'invalid_notes' using errcode = '22023';
  end if;
  if p_locale not in ('en', 'ar') then p_locale := 'en'; end if;

  -- Merge duplicate lines, then lock the product rows (sorted by id) ---------
  create temporary table if not exists _order_lines (
    product_id uuid, size text, quantity integer
  ) on commit drop;
  truncate _order_lines;

  insert into _order_lines (product_id, size, quantity)
  select (item ->> 'product_id')::uuid, item ->> 'size', sum((item ->> 'quantity')::integer)
  from jsonb_array_elements(p_items) as item
  group by 1, 2;

  if exists (select 1 from _order_lines where size not in ('S', 'M', 'L', 'XL') or quantity < 1 or quantity > 99) then
    raise exception 'invalid_line' using errcode = '22023';
  end if;

  -- Stock changes from checkouts don't bump catalog_version (see bump_catalog_version).
  perform set_config('zaza.skip_catalog_bump', 'on', true);

  perform 1 from public.products
  where id in (select product_id from _order_lines)
  order by id
  for update;

  -- Check stock for every line ----------------------------------------------
  for v_line in select * from _order_lines order by product_id, size loop
    select * into v_product from public.products where id = v_line.product_id;
    if not found or not v_product.is_active then
      v_available := 0;
    else
      v_available := case v_line.size
        when 'S' then v_product.stock_s when 'M' then v_product.stock_m
        when 'L' then v_product.stock_l else v_product.stock_xl end;
    end if;

    if v_available < v_line.quantity then
      v_issues := v_issues || jsonb_build_object(
        'product_id', v_line.product_id, 'size', v_line.size, 'quantity', v_line.quantity,
        'available', v_available,
        'reason', case when v_available = 0 then 'unavailable' else 'insufficient' end
      );
    else
      v_subtotal := v_subtotal + v_product.price * v_line.quantity;
    end if;
  end loop;

  if jsonb_array_length(v_issues) > 0 then
    return jsonb_build_object('ok', false, 'issues', v_issues);
  end if;

  -- Decrement stock (rows are locked; the CHECK constraints are a final safety net)
  for v_line in select * from _order_lines loop
    update public.products set
      stock_s  = stock_s  - case when v_line.size = 'S'  then v_line.quantity else 0 end,
      stock_m  = stock_m  - case when v_line.size = 'M'  then v_line.quantity else 0 end,
      stock_l  = stock_l  - case when v_line.size = 'L'  then v_line.quantity else 0 end,
      stock_xl = stock_xl - case when v_line.size = 'XL' then v_line.quantity else 0 end
    where id = v_line.product_id;
  end loop;

  -- Discount (locked so usage_count stays exact) ----------------------------
  if p_discount_code is not null and trim(p_discount_code) <> '' then
    select * into v_code from public.discount_codes
    where code = upper(trim(p_discount_code))
    for update;
    if found and v_code.is_active and (v_code.min_order is null or v_subtotal >= v_code.min_order) then
      v_discount := case v_code.type
        when 'percent' then round(v_subtotal * v_code.value / 100.0)::integer
        else v_code.value end;
      v_discount := least(greatest(v_discount, 0), v_subtotal);
      v_code_applied := v_code.code;
      update public.discount_codes set usage_count = usage_count + 1 where code = v_code.code;
    end if;
  end if;

  -- Delivery fee from the owner's settings ---------------------------------
  select * into v_settings from public.store_settings where id = 1;
  if found then
    v_fee := case
      when v_settings.free_delivery_threshold is not null
           and v_subtotal - v_discount >= v_settings.free_delivery_threshold then 0
      else v_settings.delivery_fee end;
  end if;

  -- Order id ZZ-YYMMDD-XXXX (Morocco date), retried on the rare collision -----
  loop
    v_suffix := '';
    for v_i in 1..4 loop
      v_suffix := v_suffix || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
    end loop;
    v_order_id := 'ZZ-' || to_char(now() at time zone 'Africa/Casablanca', 'YYMMDD') || '-' || v_suffix;
    exit when not exists (select 1 from public.orders where id = v_order_id);
  end loop;

  insert into public.orders (
    id, user_id, status, subtotal, discount, delivery_fee, total, discount_code,
    customer_name, customer_phone, customer_email, city, address, notes, locale
  ) values (
    v_order_id, auth.uid(), 'pending', v_subtotal, v_discount, v_fee, v_subtotal - v_discount + v_fee, v_code_applied,
    v_name, v_phone, v_email, v_city, v_address, v_notes, p_locale
  )
  returning access_token into v_token;

  insert into public.order_items (order_id, product_id, product_slug, product_name, image_url, size, unit_price, quantity)
  select v_order_id, p.id, p.slug, p.name,
         coalesce((select pi.url from public.product_images pi where pi.product_id = p.id order by pi.position limit 1), ''),
         l.size, p.price, l.quantity
  from _order_lines l
  join public.products p on p.id = l.product_id;

  -- A logged-in customer's server cart is emptied once the order exists.
  if auth.uid() is not null then
    delete from public.cart_items where user_id = auth.uid();
  end if;

  return jsonb_build_object('ok', true, 'order_id', v_order_id, 'access_token', v_token);
end $$;

-- Returns stock for a cancelled order (internal helper).
create or replace function public._restock_order(p_order_id text)
returns void language plpgsql security definer set search_path = public as $$
declare v_item record;
begin
  for v_item in
    select product_id, size, sum(quantity)::integer as quantity
    from public.order_items where order_id = p_order_id and product_id is not null
    group by product_id, size
    order by product_id
  loop
    update public.products set
      stock_s  = stock_s  + case when v_item.size = 'S'  then v_item.quantity else 0 end,
      stock_m  = stock_m  + case when v_item.size = 'M'  then v_item.quantity else 0 end,
      stock_l  = stock_l  + case when v_item.size = 'L'  then v_item.quantity else 0 end,
      stock_xl = stock_xl + case when v_item.size = 'XL' then v_item.quantity else 0 end
    where id = v_item.product_id;
  end loop;
end $$;

revoke all on function public._restock_order(text) from public, anon, authenticated;

-- Admin status changes: pending -> confirmed -> shipped -> delivered,
-- or cancelled from pending / confirmed / shipped (stock is returned).
create or replace function public.admin_update_order_status(p_order_id text, p_status text)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_allowed text[];
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;

  v_allowed := case v_order.status
    when 'pending'   then array['confirmed', 'cancelled']
    when 'confirmed' then array['shipped', 'cancelled']
    when 'shipped'   then array['delivered', 'cancelled']
    else array[]::text[] end;

  if not (p_status = any (v_allowed)) then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  if p_status = 'cancelled' then
    perform public._restock_order(p_order_id);
  end if;

  update public.orders set status = p_status where id = p_order_id returning * into v_order;
  return v_order;
end $$;

-- Customers can cancel their own order while it is still pending.
create or replace function public.cancel_my_order(p_order_id text)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare v_order public.orders;
begin
  select * into v_order from public.orders
  where id = p_order_id and user_id = auth.uid()
  for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;
  if v_order.status <> 'pending' then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;
  perform public._restock_order(p_order_id);
  update public.orders set status = 'cancelled' where id = p_order_id returning * into v_order;
  return v_order;
end $$;

-- Guest receipt: order + items, only with the secret token returned by place_order.
create or replace function public.get_guest_order(p_order_id text, p_token uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(o) - 'access_token' || jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.id) from public.order_items i where i.order_id = o.id), '[]'::jsonb)
  )
  from public.orders o
  where o.id = p_order_id and o.access_token = p_token;
$$;

-- After a guest who ticked "create an account" verifies their email and logs in,
-- link their earlier guest orders (same verified email) to the account.
create or replace function public.claim_guest_orders()
returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_email text;
  v_count integer;
begin
  select lower(email) into v_email from auth.users
  where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null or v_email = '' then
    return 0;
  end if;
  update public.orders set user_id = auth.uid()
  where user_id is null and lower(customer_email) = v_email;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- Admin "Customers" page: one row per profile with order stats.
create or replace function public.admin_list_customers()
returns table (
  id uuid, full_name text, phone text, email text, role text, created_at timestamptz,
  order_count bigint, total_spent bigint, last_order_at timestamptz
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name, p.phone, p.email, p.role, p.created_at,
           count(o.id) as order_count,
           coalesce(sum(o.total) filter (where o.status in ('confirmed', 'shipped', 'delivered')), 0)::bigint as total_spent,
           max(o.created_at) as last_order_at
    from public.profiles p
    left join public.orders o on o.user_id = p.id
    group by p.id
    order by max(o.created_at) desc nulls last, p.created_at desc;
end $$;

-- Admin product save: product row + ordered images in one transaction.
-- p_product uses the same field names as the table; p_images is [{url, storage_path}].
create or replace function public.admin_save_product(p_product jsonb, p_images jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_images is null or jsonb_array_length(p_images) < 2 then
    raise exception 'min_images' using errcode = '22023';
  end if;

  v_id := coalesce(nullif(p_product ->> 'id', '')::uuid, gen_random_uuid());

  insert into public.products as t (
    id, slug, name, description, fabric, fit, care, category, price, compare_at_price,
    stock_s, stock_m, stock_l, stock_xl, is_active, is_featured
  ) values (
    v_id,
    p_product ->> 'slug', p_product -> 'name', p_product -> 'description', p_product -> 'fabric',
    p_product -> 'fit', p_product -> 'care', p_product ->> 'category',
    (p_product ->> 'price')::integer, nullif(p_product ->> 'compare_at_price', '')::integer,
    (p_product ->> 'stock_s')::integer, (p_product ->> 'stock_m')::integer,
    (p_product ->> 'stock_l')::integer, (p_product ->> 'stock_xl')::integer,
    (p_product ->> 'is_active')::boolean, (p_product ->> 'is_featured')::boolean
  )
  on conflict (id) do update set
    slug = excluded.slug, name = excluded.name, description = excluded.description,
    fabric = excluded.fabric, fit = excluded.fit, care = excluded.care, category = excluded.category,
    price = excluded.price, compare_at_price = excluded.compare_at_price,
    stock_s = excluded.stock_s, stock_m = excluded.stock_m, stock_l = excluded.stock_l, stock_xl = excluded.stock_xl,
    is_active = excluded.is_active, is_featured = excluded.is_featured;

  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, url, storage_path, position)
  select v_id, img ->> 'url', nullif(img ->> 'storage_path', ''), (ord - 1)::integer
  from jsonb_array_elements(p_images) with ordinality as t(img, ord);

  return v_id;
end $$;

-- Bulk price change: [{ id, price, compare_at_price }] applied in one transaction.
create or replace function public.admin_bulk_set_prices(p_changes jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_changes is null or jsonb_typeof(p_changes) <> 'array' or jsonb_array_length(p_changes) = 0 then
    raise exception 'empty' using errcode = '22023';
  end if;

  update public.products p set
    price = c.price,
    compare_at_price = c.compare_at_price
  from jsonb_to_recordset(p_changes) as c(id uuid, price integer, compare_at_price integer)
  where p.id = c.id;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- Bulk actions on many products at once.
-- p_action: 'sold_out' | 'restock' (adds p_quantity to every size) | 'hide' | 'show'
create or replace function public.admin_bulk_products(p_ids uuid[], p_action text, p_quantity integer default 0)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_action = 'sold_out' then
    update public.products set stock_s = 0, stock_m = 0, stock_l = 0, stock_xl = 0 where id = any(p_ids);
  elsif p_action = 'restock' then
    if p_quantity is null or p_quantity < 1 or p_quantity > 10000 then
      raise exception 'invalid_quantity' using errcode = '22023';
    end if;
    update public.products set
      stock_s = stock_s + p_quantity, stock_m = stock_m + p_quantity,
      stock_l = stock_l + p_quantity, stock_xl = stock_xl + p_quantity
    where id = any(p_ids);
  elsif p_action = 'hide' then
    update public.products set is_active = false where id = any(p_ids);
  elsif p_action = 'show' then
    update public.products set is_active = true where id = any(p_ids);
  else
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

-- Deletes products and returns the Storage paths no other product still uses,
-- so the client can remove those files (duplicated products share images).
create or replace function public.admin_delete_products(p_ids uuid[])
returns text[]
language plpgsql security definer set search_path = public as $$
declare v_paths text[];
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select coalesce(array_agg(distinct storage_path), '{}') into v_paths
  from public.product_images where product_id = any(p_ids) and storage_path is not null;

  delete from public.products where id = any(p_ids);

  return coalesce((
    select array_agg(path) from unnest(v_paths) as path
    where not exists (select 1 from public.product_images pi where pi.storage_path = path)
  ), '{}');
end $$;

-- Who can call what.
revoke all on function public.place_order(jsonb, jsonb, text, text) from public;
grant execute on function public.place_order(jsonb, jsonb, text, text) to anon, authenticated;
revoke all on function public.lookup_discount(text) from public;
grant execute on function public.lookup_discount(text) to anon, authenticated;
revoke all on function public.get_guest_order(text, uuid) from public;
grant execute on function public.get_guest_order(text, uuid) to anon, authenticated;
revoke all on function public.admin_update_order_status(text, text) from public, anon;
grant execute on function public.admin_update_order_status(text, text) to authenticated;
revoke all on function public.cancel_my_order(text) from public, anon;
grant execute on function public.cancel_my_order(text) to authenticated;
revoke all on function public.claim_guest_orders() from public, anon;
grant execute on function public.claim_guest_orders() to authenticated;
revoke all on function public.admin_list_customers() from public, anon;
grant execute on function public.admin_list_customers() to authenticated;
revoke all on function public.admin_save_product(jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_product(jsonb, jsonb) to authenticated;
revoke all on function public.admin_bulk_set_prices(jsonb) from public, anon;
grant execute on function public.admin_bulk_set_prices(jsonb) to authenticated;
revoke all on function public.admin_bulk_products(uuid[], text, integer) from public, anon;
grant execute on function public.admin_bulk_products(uuid[], text, integer) to authenticated;
revoke all on function public.admin_delete_products(uuid[]) from public, anon;
grant execute on function public.admin_delete_products(uuid[]) to authenticated;
revoke all on function public.log_price_change() from public, anon, authenticated;
revoke all on function public.bump_catalog_version() from public, anon, authenticated;
revoke all on function public.set_default_address(uuid) from public, anon;
grant execute on function public.set_default_address(uuid) to authenticated;

-- =============================================================================
-- Storage: "product-images" bucket (public read, admin-only write)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product-images: public read" on storage.objects;
create policy "product-images: public read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');
drop policy if exists "product-images: admin insert" on storage.objects;
create policy "product-images: admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product-images: admin update" on storage.objects;
create policy "product-images: admin update" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product-images: admin delete" on storage.objects;
create policy "product-images: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- =============================================================================
-- Realtime: open storefronts listen to store_settings (settings + catalog_version)
-- =============================================================================

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'store_settings'
     ) then
    alter publication supabase_realtime add table public.store_settings;
  end if;
end $$;
