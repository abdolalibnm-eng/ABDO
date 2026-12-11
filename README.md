# ZAZA SHOP

ZAZA SHOP is an online streetwear store for Morocco, in English and Arabic (right-to-left).

- **Shopping:** customers shop with or without an account and pay cash on delivery. Every order can also be sent on WhatsApp.
- **Owner panel:** you run the whole store from a private panel at `/zaza-control`, with no code editing needed. That covers products, prices, stock, orders, customers, discount codes and store settings.

The store is built with Next.js, TypeScript and Tailwind CSS, and uses **Supabase** for the database, logins and image storage.

---

## Quick start (step by step, for beginners)

You need about 20 minutes, a free [Supabase](https://supabase.com) account, and later a free [Vercel](https://vercel.com) account to put the site online.

### 1. Unzip and open the folder in VS Code

1. Unzip `ZAZA-SHOP.zip`. You get a folder called `ZAZA-SHOP`.
2. Install [Visual Studio Code](https://code.visualstudio.com/) if you don't have it.
3. Open VS Code, choose **File → Open Folder…**, and select the `ZAZA-SHOP` folder.
4. Open the built-in terminal with **Terminal → New Terminal**. Every command below is typed there.

### 2. Install Node.js and the project's packages

1. Download **Node.js LTS** from <https://nodejs.org> and install it with the default options.
2. Close VS Code and open it again, so the terminal finds Node.
3. Check that it worked:

   ```bash
   node -v
   ```

   You should see a version number, for example `v22.x.x`. Version 18.18 or newer is required.
4. Install the packages:

   ```bash
   npm install
   ```

   This takes a minute or two and creates a `node_modules` folder.

### 3. Create the Supabase project and the database

1. Go to <https://supabase.com>, sign up, and click **New project**.
   - Choose a name (for example `zaza-shop`), a strong database password, and a region close to Morocco (for example *West EU*).
   - Wait about two minutes for the project to be ready.
2. In the left menu, open **SQL Editor** and click **New query**.
3. In VS Code, open `supabase/schema.sql`, select everything (Ctrl+A / Cmd+A), and copy it.
4. Paste it into the Supabase SQL editor and click **Run**. You should see "Success. No rows returned".
5. Open a **new query** and do the same with `supabase/seed.sql`. This adds:
   - the 8 sample products;
   - the discount code `ZAZA10`;
   - some sample orders;
   - default store settings.
6. **Check the "product-images" storage bucket.**
   1. Open **Storage** in the left menu. `schema.sql` already created a bucket named `product-images`, so you should see it there.
   2. If it is missing, click **New bucket**, name it exactly `product-images`, and switch **Public bucket** on.
   3. Then run `schema.sql` once more: it adds the rules that let only the admin upload.
7. **Turn on email confirmation and set the website address.**
   - Open **Authentication → Sign In / Providers → Email** and keep **Confirm email** on.
   - Open **Authentication → URL Configuration** and set:
     - **Site URL:** `http://localhost:3000` for now. You change this after deploying.
     - **Redirect URLs:** add `http://localhost:3000/**`.

### 4. Connect the app to Supabase (.env.local)

1. In VS Code, find `.env.local.example`. Make a copy named **`.env.local`** in the same folder. You can also run this command in the terminal:

   ```bash
   cp .env.local.example .env.local
   ```

2. In Supabase, open **Project Settings → API Keys** (on some dashboards: **Project Settings → API**). You need two values:
   - **Project URL**, which looks like `https://abcdxyz.supabase.co`. It is shown on the **Data API** page, or on the project's home page under **Connect**.
   - The **anon public** key. The newer `sb_publishable_…` key also works.
3. Paste them into `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://abcdxyz.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...   (your anon / publishable key)
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

> ⚠️ **Never paste the `service_role` key or the `sb_secret_…` key** into this project. Those keys skip all security rules. The app only needs the public anon key. The database rules (Row Level Security) decide what each person can do.

### 5. Create your admin (owner) account

1. Start the site (see step 6), open <http://localhost:3000/register>, and create your account with your own email.
2. Open the confirmation email and click the link.
3. In Supabase, open **SQL Editor → New query**, paste this line with **your** email, and click **Run**:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

Only **one** account can be the admin. The database refuses a second one. To hand the panel to a different account, first set the old one back to customer:

```sql
update public.profiles set role = 'customer' where role = 'admin';
update public.profiles set role = 'admin' where email = 'new-owner@example.com';
```

### 6. Run the site on your computer

```bash
npm run dev
```

- **Store:** <http://localhost:3000>
- **Owner panel:** <http://localhost:3000/zaza-control>

To get into the owner panel:

1. Log in at <http://localhost:3000/login> with your admin account. A shortcut is <http://localhost:3000/login?next=/zaza-control>.
2. Open `/zaza-control`.

Anyone who is not the admin, and anyone not logged in, sees the store's normal **"page not found"** screen at that address. The panel is not linked anywhere on the store.

Press `Ctrl + C` in the terminal to stop the site.

### 7. Put the site online for free with Vercel

**A. Put the code on GitHub**

1. Create a free account at <https://github.com>, then click **New repository**.
   - Name it `zaza-shop` and choose **Private**.
   - Click **Create repository**.
2. On the new repository page, click **uploading an existing file**.
   - Drag in **everything inside** the `ZAZA-SHOP` folder.
   - Leave out `node_modules`, `.next` and **`.env.local`**. Never upload `.env.local`.
   - Click **Commit changes**.

   If you prefer, use [GitHub Desktop](https://desktop.github.com/) instead. The included `.gitignore` already skips those three for you.

**B. Deploy on Vercel**

1. Go to <https://vercel.com>, sign up with your GitHub account, and click **Add New… → Project**.
2. Find `zaza-shop` and click **Import**. Vercel detects Next.js automatically.
3. Open **Environment Variables** and add the same three values as in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`: for now put `https://zaza-shop.vercel.app`. You fix it in step 5 below.
4. Click **Deploy**. After about two minutes you get an address like `https://zaza-shop-abc123.vercel.app`.
5. Point everything at that real address:
   - In Vercel, open **Settings → Environment Variables** and set `NEXT_PUBLIC_SITE_URL` to your real address. Then open **Deployments**, click **⋯** on the newest one, and choose **Redeploy**.
   - In Supabase, open **Authentication → URL Configuration**:
     - set **Site URL** to your real address;
     - add `https://your-address.vercel.app/**` to **Redirect URLs**.

     Keep `http://localhost:3000/**` there too if you still work locally.
6. Open your address and place a test order, then log in and open `/zaza-control`.

To use your own domain (for example `zazashop.ma`):

1. In Vercel, add it under **Settings → Domains**.
2. Use the new domain everywhere you used the `vercel.app` address: in `NEXT_PUBLIC_SITE_URL`, and in the Supabase URL settings.

Every time you upload new code to GitHub, Vercel redeploys automatically.

---

## The owner panel (`/zaza-control`)

The sidebar has six pages: **Overview, Products, Orders, Customers, Discounts, Settings**. Every action shows a green (success) or red (error) message. Changes appear immediately on open store pages, with no refresh needed.

### Products

- **Add a product:**
  - name and description in Arabic and English, plus fabric, fit and care details;
  - category, price, and an optional **old price**, which shows a crossed-out price and a "Sale" badge;
  - stock for each size (S, M, L, XL);
  - **featured** and **visible** switches;
  - several photos. Upload them from your computer or paste a link. They are compressed to WebP automatically. **Drag the photos to reorder them**; the first one is the cover.
- **Edit** any field. Click a product's name or the ✏️ icon.
- **Duplicate** a product (⧉ icon). The copy is created hidden so you can adjust it before showing it.
- **Hide or show** a product with the 👁 icon, without deleting it.
- **Delete** a product (🗑 icon, with confirmation). Past orders keep their copy of the product.
- **Quick edit:** click a price or a stock number in the table, type the new value, and press **Enter** (or **Esc** to cancel).
- **Change prices in bulk** (the "Change prices" button):
  1. Choose which products: the selected ones, one category, or all of them.
  2. Increase or decrease by an amount in MAD or by a percentage.
  3. Optionally round prices to end in **9** (349, 399…).
  4. Check the old → new preview table, then confirm.
- **Bulk actions:** tick several products, then mark them sold out, restock (adds units to every size), hide, show, or delete.
- **Price history** (🕘 icon): every price change, with date, old price and new price.

### Settings

- **WhatsApp number:** where customers send orders. Type it like `0646104559`; it is saved as `212646104559`.
- **Announcement bar:** text in English and Arabic, shown at the top of the store. Leave it empty to hide the bar.
- **Delivery fee** and **free delivery from** amount. These apply to the cart, the checkout and the order itself.
- **Admin password:** change your login password. You must type your current password first.

---

## How it works (for developers)

```
UI components ──► Zustand stores ──► repositories (lib/repositories) ──► Supabase (RLS + RPC + Realtime)
```

- **Repositories.** The UI only talks to `lib/repositories`. The Supabase implementations live in `lib/repositories/supabase/`:
  - products
  - orders
  - discounts
  - customers
  - settings
- **Security is in the database (Row Level Security).**
  - Anyone can read visible products and the store settings.
  - Customers can read and edit only their own profile, addresses, cart, wishlist and orders.
  - Only the admin can change products, discounts, settings and orders.
  - A unique index allows only one admin.
- **Hidden owner panel.**
  - `middleware.ts` checks the Supabase session on the server and makes sure the profile has `role = 'admin'`.
  - `app/zaza-control/layout.tsx` repeats that check.
  - Everyone else gets the normal 404 page (HTTP 404). Admin responses send `X-Robots-Tag: noindex`, and pages carry a `noindex` meta tag.
  - The path is left out of the sitemap and disallowed in `robots.txt`.
  - The middleware matcher is generic on purpose: Next.js ships the matcher to the browser, so it must not contain the panel's path.
- **Orders** are created by the `place_order` Postgres function in one transaction. It locks the product rows, checks and decrements stock, applies the discount and the delivery fee, and creates the order. Two customers can never buy the same last item.
- **Bulk tools** run in single transactions: `admin_bulk_set_prices`, `admin_bulk_products` and `admin_delete_products`. A trigger fills `product_price_history`.
- **Live updates.** Any admin change to products bumps `store_settings.catalog_version`. Open storefronts listen to `store_settings` through Supabase Realtime and reload instantly. Checkouts don't bump it, so they never compete for that row.
- **LocalStorage** holds only the guest cart and the language choice.

### Main files

```
supabase/schema.sql    Tables, indexes, RLS policies, functions, storage bucket, realtime
supabase/seed.sql      Sample products, ZAZA10, sample orders, default settings
middleware.ts          Server-side admin check for /zaza-control (404 for everyone else)
app/(store)/           Store pages (home, shop, product, checkout, order, account, login…)
app/zaza-control/      Owner panel pages (overview, products, orders, customers, discounts, settings)
components/admin/      Panel UI (ProductsAdmin, products/BulkPriceModal, SettingsAdmin…)
lib/repositories/      Data access layer (Supabase)
lib/store/             Zustand stores (cart, products, store settings, auth…)
locales/en.json, ar.json   All texts (Arabic is type-checked against English)
```

### Useful commands

```bash
npm run dev          # development server on http://localhost:3000
npm run build        # production build (must pass before deploying)
npm start            # run the production build
npm run lint         # code checks
npm run typecheck    # TypeScript checks
```

Optional, with Docker installed, to run Supabase on your own computer:

```bash
npm run db:start     # start local Supabase (prints a local URL and anon key for .env.local)
npm run db:reset     # re-create the database from schema.sql + seed.sql
npm run db:types     # regenerate lib/supabase/database.types.ts after schema changes
```

When Supabase runs locally, verification emails appear in Mailpit at <http://127.0.0.1:54324>.

### Continue with Google (optional)

1. In Google Cloud Console, create an **OAuth client ID** of type Web application.
2. Set the authorized redirect URI to `https://<your-project>.supabase.co/auth/v1/callback`.
3. In Supabase, open **Authentication → Sign In / Providers → Google**, turn it on, and paste the client ID and secret.
