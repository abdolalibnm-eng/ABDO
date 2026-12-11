# ZAZA SHOP

Bilingual (English / Arabic RTL) streetwear storefront for the Moroccan market. Built with Next.js 15 (App Router), TypeScript in strict mode, Tailwind CSS and Zustand. Customers pay cash on delivery, and every order can be confirmed over WhatsApp. An admin dashboard covers products, orders, discount codes and backups.

## Architecture

All data goes through a **repository layer** (`lib/repositories`). It is a set of async interfaces with a LocalStorage implementation, and `lib/repositories/index.ts` picks which implementation is active. **Zustand stores** (`lib/store`) keep the in-memory state the UI reads:

- Cart, settings and the admin session are persisted with Zustand's `persist` middleware.
- Catalog, orders and discount codes are loaded through the repositories, which are their persistence layer. They are not also copied by `persist`, because base64 images would then be stored twice in the ~5 MB LocalStorage budget. It also means switching to a server database never touches a store.

**Business rules** live in plain functions:

- `lib/services/checkout.ts` re-validates stock, reserves it atomically, applies the discount and creates the order.
- `lib/utils/*` handles price formatting, the WhatsApp message, zod validation and analytics.

**Locale:** the server reads the locale from a cookie (falling back to `Accept-Language`), so the first HTML already has the right `lang`, `dir` and strings. Persisted stores use `skipHydration` and are rehydrated after mount by `StoreBootstrap`, and components show skeletons until then. This avoids hydration mismatches.

**Design system:** all colors, radii and type tokens are defined once in `lib/design-tokens.ts`, consumed by `tailwind.config.ts`.

## File tree

```
app/
  layout.tsx                 Root: fonts, <html lang/dir> from cookie, providers, metadata
  globals.css                Base styles, RTL tweaks, focus ring, reduced motion
  icon.svg  robots.ts  sitemap.ts  not-found.tsx  error.tsx
  (store)/                   Storefront route group (header, footer, cart drawer, search)
    layout.tsx
    page.tsx                 /           Home: hero, featured drop, manifesto, categories, catalog
    shop/page.tsx            /shop       Catalog with URL-synced filters + sort
    product/[slug]/page.tsx  /product/x  Product page (server metadata, client view)
    checkout/page.tsx        /checkout   Cash-on-delivery checkout
    order/[id]/page.tsx      /order/x    Receipt + "Send order on WhatsApp"
  admin/
    layout.tsx               PIN gate + admin shell
    page.tsx                 /admin            Overview (KPIs, chart, best sellers, low stock)
    products/page.tsx        /admin/products   CRUD, images (URL or upload), sold out / restock
    orders/page.tsx          /admin/orders     Filters, search, detail drawer, status changes, CSV
    discounts/page.tsx       /admin/discounts  Create / enable / disable / delete codes
    data/page.tsx            /admin/data       CSV + JSON export, JSON import, reset

components/
  ui/          Button Input/Textarea Select Field Badge Drawer Modal ConfirmDialog SizePill
               Skeleton Toast EmptyState QuantityStepper Switch Tabs (index.ts barrel)
  layout/      Header MobileMenu SearchOverlay LanguageSwitcher Wordmark Footer SkipLink
               NotFoundView navLinks
  home/        HomeView Hero SectionHeading
  shop/        ShopView Filters
  product/     ProductCard ProductGrid ProductGallery ProductView SizeGuide RelatedProducts
               Price ProductImage ProductJsonLd
  cart/        CartDrawer CartLineItem CartTotals DiscountCodeInput
  checkout/    CheckoutView OrderSummary
  order/       OrderReceipt OrderStatusBadge
  admin/       AdminShell PinGate StorageWarning AdminPageHeader Overview RevenueChart
               ProductsAdmin ProductForm ImageInput OrdersAdmin OrderDetail DiscountsAdmin DataAdmin
  providers/   Providers StoreBootstrap

lib/
  config.ts             Store name, WhatsApp number, admin PIN hash, thresholds
  design-tokens.ts      Color tokens (shared by Tailwind and Recharts)
  i18n/                 dictionaries (typed keys), LocaleProvider, useTranslation, server helpers
  repositories/         types.ts (interfaces)  localStorage.ts (impl)  index.ts (the switch)
  store/                cartStore productStore orderStore discountStore settingsStore
                        adminStore uiStore toastStore hydrationStore
  services/checkout.ts  placeOrder()
  hooks/                useCart useShopFilters useDebounce useFocusTrap useScrollLock
                        usePresence useMediaQuery
  utils/                format whatsapp validation (zod) id phone stock discount search
                        analytics csv image storage sha256 download cn

types/index.ts          Product, Variant, CartItem, Order, OrderStatus, DiscountCode, ...
data/                   seed.ts (8 products, ZAZA10, 4 orders)  cities.ts  sizeGuide.ts
locales/                en.json  ar.json  (ar.json is type-checked against en.json)
```

## Setup

Requires Node.js 18.18 or newer (tested on Node 22).

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start   # production
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
```

Optional: set `NEXT_PUBLIC_SITE_URL` (e.g. `https://zazashop.ma`) so canonical, Open Graph and sitemap URLs are absolute.

Admin: open `/admin`, default PIN **2580**.

## Common changes

### WhatsApp number
Edit `whatsappNumber` in `lib/config.ts`: international format, digits only (`212646104559`). It is the only place the number is defined. The checkout receipt, footer contact link and admin tools all import it from there.

### Admin PIN
1. Generate the SHA-256 of your new PIN:
   ```bash
   echo -n "YOUR_PIN" | sha256sum
   ```
   (or in a browser console: `crypto.subtle.digest("SHA-256", new TextEncoder().encode("YOUR_PIN")).then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2,"0")).join("")))`)
2. Paste the hex digest into `adminPinHash` in `lib/config.ts`.

Session length (2 h), max attempts (5) and lockout (60 s) are also set in `lib/config.ts`.

> The PIN gate runs in the browser and is **not real security**. Move to Supabase Auth with Row Level Security before going public (see below).

### Sample products / discount / orders
Edit `data/seed.ts`. The seed is only written on the first visit, when no data exists yet. To re-apply it after editing, use **Admin, Data, Reset store**, or clear the site's LocalStorage. Prices are integers in MAD. Each product needs at least 2 images; the second is shown on hover.

### Texts and translations
All UI copy lives in `locales/en.json` and `locales/ar.json`. Adding a key to `en.json` without adding it to `ar.json` fails the build.

### Colors and typography
Edit `lib/design-tokens.ts` (colors) and `tailwind.config.ts` (radii, type scale, letter-spacing). Components only use token classes.

### Images from other hosts
Unsplash and Pexels images are optimized by `next/image`. URLs from any other https host, and uploaded images, are shown unoptimized. To optimize another host, add it to `images.remotePatterns` in `next.config.ts` and to `isOptimizableImage()` in `lib/utils/image.ts`.

## Swapping LocalStorage for Supabase

The app only talks to `repositories` from `lib/repositories/index.ts`, so the switch is contained.

1. Install the client: `npm i @supabase/supabase-js`, and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to `.env.local`.

2. Create the tables (SQL editor):
   ```sql
   create table products (
     id text primary key, slug text unique not null,
     name jsonb not null, description jsonb not null, fabric jsonb not null, fit jsonb not null, care jsonb not null,
     category text not null check (category in ('tops','bottoms','outerwear','accessories')),
     price int not null check (price > 0), compare_at_price int,
     images text[] not null, stock jsonb not null default '{"S":0,"M":0,"L":0,"XL":0}',
     is_active boolean not null default true, is_featured boolean not null default false,
     created_at timestamptz not null default now()
   );
   create table orders (
     id text primary key, items jsonb not null, subtotal int not null, discount int not null, total int not null,
     discount_code text, customer jsonb not null,
     status text not null check (status in ('pending','confirmed','delivered','cancelled')),
     locale text not null, payment_method text not null default 'cod',
     created_at timestamptz not null default now(), updated_at timestamptz not null default now()
   );
   create table discount_codes (
     code text primary key, type text not null check (type in ('percent','fixed')), value int not null,
     min_order int, is_active boolean not null default true, usage_count int not null default 0,
     created_at timestamptz not null default now()
   );
   ```

3. Make stock reservation atomic with a Postgres function. It checks every line and decrements them all in one transaction, or raises an error with the issues:
   ```sql
   create or replace function reserve_stock(lines jsonb) returns jsonb language plpgsql as $$
   declare l jsonb; available int; issues jsonb := '[]';
   begin
     for l in select * from jsonb_array_elements(lines) loop
       select (stock->>(l->>'size'))::int into available from products
         where id = l->>'productId' and is_active for update;
       if available is null or available < (l->>'quantity')::int then
         issues := issues || jsonb_build_object('productId', l->>'productId', 'size', l->>'size',
           'quantity', (l->>'quantity')::int, 'available', coalesce(available, 0),
           'reason', case when coalesce(available,0) = 0 then 'unavailable' else 'insufficient' end);
       end if;
     end loop;
     if jsonb_array_length(issues) > 0 then return jsonb_build_object('ok', false, 'issues', issues); end if;
     for l in select * from jsonb_array_elements(lines) loop
       update products set stock = jsonb_set(stock, array[l->>'size'],
         to_jsonb((stock->>(l->>'size'))::int - (l->>'quantity')::int)) where id = l->>'productId';
     end loop;
     return jsonb_build_object('ok', true);
   end $$;
   ```
   For full atomicity, move order creation and the discount usage increment into the same function (or a `place_order` RPC) and call it from `lib/services/checkout.ts`.

4. Create `lib/repositories/supabase.ts` that exports `supabaseRepositories: Repositories`, implementing the interfaces in `lib/repositories/types.ts`. Map snake_case columns to the camelCase types. `reserveStock` calls `supabase.rpc("reserve_stock", { lines })`. `subscribe` can use Supabase Realtime (`supabase.channel(...).on("postgres_changes", ...)`) to refresh other tabs and devices.

5. Change **one line** in `lib/repositories/index.ts`:
   ```ts
   import { supabaseRepositories as active } from "./supabase";
   ```

6. Secure it:
   - Replace the PIN gate (`components/admin/PinGate.tsx`, `lib/store/adminStore.ts`) with Supabase Auth.
   - Enable Row Level Security: public `select` on active products; `insert` on orders through the RPC only; everything else limited to admin users.
   - Move product images to Supabase Storage instead of base64.
   - Optionally move product metadata (`generateMetadata`, JSON-LD, sitemap) to server-side queries instead of the seed file.

## Notes

- **Order IDs** use the format `ZZ-YYMMDD-XXXX`, with an unambiguous alphabet.
- **Phone numbers** accept `06/07 XX XX XX XX`, `+212…` or `00212…`, and are stored normalised as `+212XXXXXXXXX`.
- **Cancelling an order** in the admin returns its items to stock. Delivered and cancelled are final states.
- **Uploaded images** are resized to 1200 px maximum and re-encoded as WebP. The admin warns when LocalStorage passes 80% of its ~5 MB budget.
- **Sync between tabs:** changes made in one tab (cart, orders, products) appear in other open tabs.
