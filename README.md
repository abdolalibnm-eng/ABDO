# ZAZA SHOP

ZAZA SHOP is a streetwear storefront for the Moroccan market, in English and Arabic (RTL).

- **Frontend:** Next.js 15 (App Router), TypeScript in strict mode, Tailwind CSS and Zustand.
- **Backend:** Supabase (Postgres, Auth and Storage).
- **Payment:** customers pay cash on delivery, and every order can be confirmed over WhatsApp.
- **Accounts:** customers can shop as guests or create an account to save addresses, track orders and keep a wishlist.
- **Admin:** admins sign in with Supabase Auth and manage products, orders, customers and discount codes.

## Architecture

```
UI components ──► Zustand stores ──► repositories (lib/repositories) ──► Supabase (RLS + RPC)
```

- **Repository pattern.** The UI only talks to `repositories` from `lib/repositories/index.ts`. The Supabase implementations are in `lib/repositories/supabase/`:
  - `SupabaseProductRepository`
  - `SupabaseOrderRepository`
  - `SupabaseDiscountRepository`
  - `SupabaseCustomerRepository`, which covers profiles, addresses, the server cart, the wishlist and the admin customer list.

  Supabase errors become a typed `RepositoryError`, with the code `not-found`, `conflict`, `forbidden`, `invalid`, `network` or `unknown`.
- **LocalStorage holds only the guest cart and the language preference.** Everything else lives in Postgres.
  - A signed-in user's cart is stored in the `cart_items` table.
  - When a guest logs in, their LocalStorage cart is merged into their account cart. For a line in both carts, the larger quantity is kept.
- **Row Level Security.** Every table has RLS enabled:
  - Anyone can read active products and their images.
  - A customer can read and update only their own profile, addresses, cart, wishlist and orders.
  - Only users with `profiles.role = 'admin'` can write products and discount codes, or update any order.
  - Customers cannot change their own `role`; a trigger blocks it.
- **Orders are created by a single Postgres function**, `place_order(...)`. In one transaction it:
  1. locks every product row it needs with `SELECT … FOR UPDATE`, in a fixed order so two orders cannot deadlock;
  2. checks the stock of every size;
  3. checks the discount code and counts the use;
  4. decrements stock and inserts the order and its lines.

  If two customers try to buy the last item at the same moment, the second transaction waits for the first to finish. It then sees zero stock and gets an "unavailable" result. Clients cannot insert orders directly.
- **Order status** goes `pending → confirmed → shipped → delivered`, through `admin_update_order_status`. An order can be cancelled from pending, confirmed or shipped, and cancelling puts its items back in stock. Customers can cancel their own pending orders with `cancel_my_order`.
- **Guest orders** get a secret `access_token`. The receipt link `/order/<id>?t=<token>` reads the order through the `get_guest_order` RPC. When a guest later verifies an account with the same email, `claim_guest_orders` attaches those orders to the account.
- **Product images** are compressed to WebP in the browser (at most 1200 px) and uploaded to the public Storage bucket `product-images`. Anyone can read it; only admins can write to it.
- **SEO.** Product metadata, JSON-LD and the sitemap are rendered on the server with the anon key, through `lib/server/catalog.ts`.

## Setup

You need Node.js 18.18 or newer (tested on 22), and one of the following:

- a Supabase project (hosted), or
- Docker, to run Supabase locally.

```bash
npm install
cp .env.local.example .env.local   # then fill in the two Supabase values
```

### Environment variables

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → `anon` / publishable key |
| `NEXT_PUBLIC_SITE_URL` | Optional. Public URL of the store, used for canonical, Open Graph and sitemap URLs. |

> **Never put the `service_role` / secret key in this app.** Any `NEXT_PUBLIC_*` variable is shipped to the browser. The app is built to run on the anon key alone: RLS policies and `security definer` functions decide what each user can do.

### Option A: hosted Supabase project

1. Create a project at supabase.com.
2. In the **SQL Editor**, run `supabase/schema.sql`. It creates the tables, indexes, RLS policies, RPC functions and the Storage bucket.
3. Run `supabase/seed.sql`. It adds the 8 sample products, the `ZAZA10` code and 5 sample orders.
4. Go to **Authentication → URL Configuration**:
   - Set the **Site URL** to your store URL.
   - Add `https://YOUR-DOMAIN/auth/callback` to **Redirect URLs**, plus `http://localhost:3000/auth/callback` for development.
5. Go to **Authentication → Providers → Email** and keep **Confirm email** turned on.
6. Copy the URL and anon key into `.env.local`, then run `npm run dev`.

### Option B: local Supabase (Docker)

```bash
npm run db:start     # starts Postgres, Auth, Storage and Mailpit; prints the URL and anon key
npm run db:reset     # (re)applies supabase/schema.sql and supabase/seed.sql
npm run dev
```

- Put the printed API URL (`http://127.0.0.1:54321`) and anon key in `.env.local`.
- Verification and password-reset emails are caught by Mailpit at <http://127.0.0.1:54324>.
- After changing the schema, run `npm run db:types` to regenerate `lib/supabase/database.types.ts`.

### Create the first admin

Admins are ordinary accounts with `role = 'admin'`.

1. Sign up through `/register` and verify the email.
2. Run this in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

3. Open `/admin` and sign in with that account. Signed-in users who are not admins see a "no access" screen.

### Continue with Google

1. In Google Cloud Console, create an **OAuth client ID** of type Web application.
2. Set its authorized redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`. For local development use `http://127.0.0.1:54321/auth/v1/callback`.
3. In Supabase, open **Authentication → Providers → Google**, turn it on, and paste the client ID and secret.
4. For the local CLI, set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in your shell. Then set `"enabled": true` under `auth.external.google` in `supabase/config.jsonc`.

After a Google sign-in, the user lands on `/auth/callback`, which completes the sign-in and sends them on.

### Scripts

```bash
npm run dev          # http://localhost:3000
npm run build && npm start
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run db:start | db:stop | db:reset | db:types
```

## Customer accounts

- **No login wall.** Visitors can browse and add to the cart without an account. At checkout they choose between **Continue as guest** and **Log in / Create account**. Guests can tick "Create an account to track my order"; the account is created after the order is placed, and the order is attached once the email is verified.
- **Auth:**
  - email and password, with email verification and a show/hide toggle;
  - a password strength meter, with a minimum of 8 characters;
  - a "Forgot password" flow;
  - Continue with Google.

  The sign-up form asks for full name, Moroccan phone number (`06…`, `07…`, `+212…`), email and password. All auth pages exist in English and Arabic (RTL).
- **`/account`** has four tabs:
  - **Profile:** full name, phone, and email. Changing the email sends a confirmation to the new address.
  - **Addresses:** several delivery addresses. Each has a label, city, neighborhood, street, building or apartment, landmark and notes for the delivery person, and one is the default.
  - **My orders:** status, detail, **Reorder**, and cancel while the order is still pending.
  - **Wishlist:** filled by the heart button on product cards and product pages.
- **Signed-in checkout** fills in the name, phone and default address. The customer can pick another saved address, or enter a new one and save it.
- **Admin → Customers** shows each customer's name, phone, number of orders and total spent. Total spent counts confirmed, shipped and delivered orders. Click a row to see their orders and addresses.

## File tree (main parts)

```
supabase/
  schema.sql   seed.sql   config.jsonc (local CLI)
app/
  (store)/     home, shop, product/[slug], checkout, order/[id],
               login, register, forgot-password, auth/callback, auth/reset-password, account
  admin/       overview, products, orders, customers, discounts  (AdminGate = Supabase Auth, role=admin)
components/
  auth/        LoginForm RegisterForm ForgotPasswordForm ResetPasswordForm GoogleButton PasswordStrength AuthCallback
  account/     AccountView ProfileTab AddressesTab OrdersTab WishlistTab AddressFields AddressFormModal
  admin/       AdminGate AdminShell Overview ProductsAdmin ProductForm ImageInput OrdersAdmin OrderDetail
               CustomersAdmin DiscountsAdmin
  providers/   AuthSync (session → profile, cart merge, wishlist)  StoreBootstrap
  …            ui, layout, home, shop, product, cart, checkout, order
lib/
  config.ts            Store name, WhatsApp number, thresholds
  supabase/            env, browser client, server client, generated database types
  repositories/        types.ts (interfaces), supabase/* (implementations), index.ts
  store/               auth, cart, wishlist, address, customer, product, order, discount, settings, ui, toast
  services/            checkout.ts (place_order RPC), auth.ts (sign up / in / reset / Google)
  server/catalog.ts    server-side product queries for metadata, JSON-LD and the sitemap
  utils/               validation (zod), image (WebP), whatsapp, phone, format, analytics, …
locales/               en.json  ar.json  (ar.json is type-checked against en.json)
```

## Common changes

- **WhatsApp number:** `whatsappNumber` in `lib/config.ts`, in international format, digits only. It is the only place the number is defined.
- **Texts and translations:** `locales/en.json` and `locales/ar.json`. A key missing from `ar.json` fails the build.
- **Colors and typography:** `lib/design-tokens.ts` and `tailwind.config.ts`.
- **Delivery cities:** `data/cities.ts`.
- **Sample data:** `supabase/seed.sql`. Prices are integers in MAD, and each product needs at least 2 images.

## Notes

- **Order IDs** look like `ZZ-YYMMDD-XXXX`. The date is taken in the Africa/Casablanca time zone, and the ID is generated in the database.
- **Phone numbers** are stored normalized as `+212XXXXXXXXX`.
- **Uploads** are limited to 2 MB and to WebP, JPEG or PNG; the bucket enforces this. When a product loses an image, the file is removed from Storage on save.
