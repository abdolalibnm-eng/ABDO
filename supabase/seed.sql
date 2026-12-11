-- =============================================================================
-- ZAZA SHOP: sample data. Run after schema.sql (`npx supabase db reset` does both).
-- Safe to re-run: every insert skips rows that already exist.
--
-- Creating the first admin
--   1. Sign up in the store (/register) or create the user in Supabase Studio > Authentication.
--   2. Run in the SQL editor (as the postgres role, which bypasses the role guard):
--        update public.profiles set role = 'admin' where email = 'you@example.com';
-- =============================================================================

-- Products (8) ------------------------------------------------------------------
insert into public.products (id, slug, name, description, fabric, fit, care, category, price, compare_at_price, stock_s, stock_m, stock_l, stock_xl, is_active, is_featured, created_at) values
  ('a0000000-0000-4000-8000-000000000001', 'heavyweight-oversized-tee',
   '{"en":"Heavyweight Oversized Tee","ar":"تيشيرت أوفرسايز ثقيل"}'::jsonb,
   '{"en":"Our foundation piece. A 300 GSM boxy tee with dropped shoulders, a thick ribbed collar and a slightly cropped body that sits clean over cargos or denim.","ar":"القطعة الأساسية في مجموعتنا. تيشيرت بقصة مربعة بوزن 300 غرام، أكتاف منخفضة، ياقة مضلعة سميكة وطول قصير قليلاً يناسب الكارغو أو الجينز."}'::jsonb,
   '{"en":"100% combed cotton jersey, 300 GSM. Pre-shrunk and garment-washed.","ar":"قطن ممشط 100٪، 300 غرام. معالج ضد الانكماش ومغسول بعد الخياطة."}'::jsonb,
   '{"en":"Oversized, boxy fit. Model is 183 cm and wears size L. Size down for a regular fit.","ar":"قصة واسعة ومربعة. العارض طوله 183 سم ويرتدي مقاس L. اختر مقاساً أصغر لقصة عادية."}'::jsonb,
   '{"en":"Machine wash cold inside out. Do not tumble dry. Iron on low heat.","ar":"غسيل بالماء البارد مقلوباً. لا تستعمل المجفف. كيّ على حرارة منخفضة."}'::jsonb,
   'tops', 249, null, 5, 8, 6, 4, true, true, now() - interval '40 days'),
  ('a0000000-0000-4000-8000-000000000002', 'essential-hoodie',
   '{"en":"Essential Hoodie","ar":"هودي إيسنشال"}'::jsonb,
   '{"en":"A heavyweight brushed-back fleece hoodie with a double-layer hood, kangaroo pocket and ribbed cuffs. Built to be worn daily for years.","ar":"هودي من الصوف المبطن الثقيل بقلنسوة مزدوجة، جيب أمامي وأكمام مضلعة. مصمم ليُلبس يومياً لسنوات."}'::jsonb,
   '{"en":"80% cotton, 20% polyester brushed fleece, 450 GSM.","ar":"80٪ قطن، 20٪ بوليستر، صوف مبطن 450 غرام."}'::jsonb,
   '{"en":"Relaxed fit with dropped shoulders. True to size.","ar":"قصة مريحة بأكتاف منخفضة. المقاس مطابق."}'::jsonb,
   '{"en":"Machine wash cold with similar colours. Lay flat to dry.","ar":"غسيل بالماء البارد مع ألوان مشابهة. يجفف مفروداً."}'::jsonb,
   'tops', 449, 529, 0, 4, 7, 3, true, true, now() - interval '30 days'),
  ('a0000000-0000-4000-8000-000000000003', 'zip-hoodie',
   '{"en":"Full-Zip Hoodie","ar":"هودي بسحاب كامل"}'::jsonb,
   '{"en":"A structured full-zip hoodie with a matte metal two-way zipper, hidden phone pocket and a clean, label-free finish.","ar":"هودي بسحاب كامل معدني مطفي باتجاهين، جيب مخفي للهاتف وتشطيب نظيف بدون شعارات."}'::jsonb,
   '{"en":"100% cotton loopback terry, 420 GSM.","ar":"قطن 100٪ تيري، 420 غرام."}'::jsonb,
   '{"en":"Regular fit, slightly boxy through the body.","ar":"قصة عادية، مربعة قليلاً على مستوى الجسم."}'::jsonb,
   '{"en":"Close the zipper before washing. Machine wash cold, do not bleach.","ar":"أغلق السحاب قبل الغسيل. غسيل بالماء البارد، بدون مبيض."}'::jsonb,
   'tops', 499, null, 1, 1, 0, 0, true, true, now() - interval '12 days'),
  ('a0000000-0000-4000-8000-000000000004', 'cargo-pants',
   '{"en":"Utility Cargo Pants","ar":"سروال كارغو"}'::jsonb,
   '{"en":"Wide-leg cargo pants with articulated knees, bellowed side pockets and adjustable drawcord hems so you can wear them straight or stacked.","ar":"سروال كارغو واسع بركب مفصلة، جيوب جانبية واسعة وأطراف قابلة للتعديل لتلبسه مستقيماً أو مجمّعاً."}'::jsonb,
   '{"en":"100% cotton ripstop, 280 GSM.","ar":"قطن 100٪ ريبستوب، 280 غرام."}'::jsonb,
   '{"en":"Relaxed straight leg, mid rise. True to size.","ar":"قصة مستقيمة مريحة، خصر متوسط. المقاس مطابق."}'::jsonb,
   '{"en":"Machine wash cold. Tumble dry low. Do not dry clean.","ar":"غسيل بالماء البارد. تجفيف على حرارة منخفضة. لا تنظيف جاف."}'::jsonb,
   'bottoms', 399, null, 6, 9, 5, 4, true, false, now() - interval '25 days'),
  ('a0000000-0000-4000-8000-000000000005', 'relaxed-sweatpants',
   '{"en":"Relaxed Sweatpants","ar":"سروال رياضي مريح"}'::jsonb,
   '{"en":"Heavy fleece sweatpants with an elasticated waistband, deep side pockets and ribbed cuffs. Made to match the Essential Hoodie.","ar":"سروال رياضي من الصوف الثقيل بخصر مطاطي، جيوب جانبية عميقة وأطراف مضلعة. مصمم ليتناسق مع هودي إيسنشال."}'::jsonb,
   '{"en":"80% cotton, 20% polyester brushed fleece, 420 GSM.","ar":"80٪ قطن، 20٪ بوليستر، صوف مبطن 420 غرام."}'::jsonb,
   '{"en":"Relaxed fit with a tapered ankle.","ar":"قصة مريحة تضيق عند الكاحل."}'::jsonb,
   '{"en":"Machine wash cold inside out. Lay flat to dry.","ar":"غسيل بالماء البارد مقلوباً. يجفف مفروداً."}'::jsonb,
   'bottoms', 349, null, 3, 5, 4, 2, true, true, now() - interval '18 days'),
  ('a0000000-0000-4000-8000-000000000006', 'technical-jacket',
   '{"en":"Technical Shell Jacket","ar":"جاكيت تقني"}'::jsonb,
   '{"en":"A water-repellent shell with taped seams, a stowable hood and four utility pockets. Light enough for spring, protective enough for a rainy Tanger winter.","ar":"جاكيت مقاوم للماء بخياطة مختومة، قلنسوة قابلة للطي وأربعة جيوب عملية. خفيف للربيع ومحمي بما يكفي لشتاء طنجة الممطر."}'::jsonb,
   '{"en":"100% nylon with DWR coating. Mesh lining.","ar":"نايلون 100٪ مع طبقة مقاومة للماء. بطانة شبكية."}'::jsonb,
   '{"en":"Regular fit, room for a hoodie underneath.","ar":"قصة عادية، تتسع لهودي تحتها."}'::jsonb,
   '{"en":"Hand wash cold. Hang dry away from direct heat.","ar":"غسيل يدوي بالماء البارد. يجفف معلقاً بعيداً عن الحرارة."}'::jsonb,
   'outerwear', 699, null, 0, 0, 0, 0, true, false, now() - interval '35 days'),
  ('a0000000-0000-4000-8000-000000000007', 'bomber-jacket',
   '{"en":"Satin Bomber Jacket","ar":"جاكيت بومبر"}'::jsonb,
   '{"en":"A lightly padded bomber with a satin face, ribbed collar and cuffs, and a utility sleeve pocket. The finishing layer of the collection.","ar":"جاكيت بومبر مبطن بخفة بواجهة ساتان، ياقة وأكمام مضلعة وجيب عملي على الكم. الطبقة الأخيرة في المجموعة."}'::jsonb,
   '{"en":"Shell: 100% polyester satin. Fill: 100% recycled polyester.","ar":"الخارج: ساتان بوليستر 100٪. الحشو: بوليستر معاد تدويره 100٪."}'::jsonb,
   '{"en":"Boxy fit, cropped at the waist. True to size.","ar":"قصة مربعة، قصيرة عند الخصر. المقاس مطابق."}'::jsonb,
   '{"en":"Dry clean only.","ar":"تنظيف جاف فقط."}'::jsonb,
   'outerwear', 799, 949, 2, 3, 2, 1, true, true, now() - interval '8 days'),
  ('a0000000-0000-4000-8000-000000000008', 'washed-cap',
   '{"en":"Washed Six-Panel Cap","ar":"كاسكيت مغسولة"}'::jsonb,
   '{"en":"An unstructured six-panel cap in pigment-washed cotton twill with a curved brim and a brass strap closure.","ar":"كاسكيت بست قطع من قماش التويل القطني المغسول، حافة مقوسة وإبزيم نحاسي قابل للتعديل."}'::jsonb,
   '{"en":"100% cotton twill, pigment washed.","ar":"تويل قطني 100٪، مغسول بالصبغة."}'::jsonb,
   '{"en":"S and M fit 55-57 cm, L and XL fit 59-61 cm. Adjustable strap.","ar":"S و M تناسب 55-57 سم، L و XL تناسب 59-61 سم. حزام قابل للتعديل."}'::jsonb,
   '{"en":"Spot clean only. Reshape while damp.","ar":"تنظيف موضعي فقط. أعد تشكيلها وهي رطبة."}'::jsonb,
   'accessories', 149, null, 4, 6, 6, 3, true, false, now() - interval '20 days')
on conflict (id) do nothing;

insert into public.product_images (product_id, url, position)
select v.product_id::uuid, v.url, v.position from (values
  ('a0000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000001', 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000002', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000003', 'https://images.unsplash.com/photo-1509942774463-acf339cf87d5?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000004', 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1588117305388-c2631a279f82?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000005', 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1548883354-94bcfe321cbb?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000006', 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000007', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1200&q=80', 1),
  ('a0000000-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=1200&q=80', 0),
  ('a0000000-0000-4000-8000-000000000008', 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=1200&q=80', 1)
) as v(product_id, url, position)
where not exists (select 1 from public.product_images pi where pi.product_id = v.product_id::uuid);

-- Discount codes ---------------------------------------------------------------
insert into public.discount_codes (code, type, value, min_order, is_active, usage_count, created_at)
values ('ZAZA10', 'percent', 10, null, true, 1, now() - interval '45 days')
on conflict (code) do nothing;

-- Sample orders (guest orders, one per status) -----------------------------------
-- Inserted directly, so stock is not decremented for them (they represent past sales).
do $$
declare
  v_orders jsonb := '[
    {"suffix":"K7QM","days":1,"status":"pending","locale":"en","code":null,
     "name":"Yassine El Amrani","phone":"+212661234567","city":"Casablanca",
     "address":"24 Rue Ibnou Majid, Maârif","notes":"Call before delivery please",
     "items":[["essential-hoodie","L",1],["relaxed-sweatpants","L",1]]},
    {"suffix":"P3XD","days":4,"status":"confirmed","locale":"ar","code":"ZAZA10",
     "name":"سلمى بناني","phone":"+212712345678","city":"Rabat",
     "address":"حي أكدال، شارع فال ولد عمير، رقم 12","notes":"",
     "items":[["heavyweight-oversized-tee","M",2],["washed-cap","M",1]]},
    {"suffix":"F5LS","days":6,"status":"shipped","locale":"en","code":null,
     "name":"Karim Alaoui","phone":"+212698765432","city":"Fès",
     "address":"Route d''Imouzzer, Résidence Atlas, Imm. 3, Apt 9","notes":"Leave with the concierge",
     "items":[["zip-hoodie","S",1]]},
    {"suffix":"B9RT","days":11,"status":"delivered","locale":"en","code":null,
     "name":"Omar Tazi","phone":"+212650987654","city":"Marrakech",
     "address":"Résidence Al Majd, Gueliz, Apt 7","notes":"",
     "items":[["bomber-jacket","M",1],["cargo-pants","M",1]]},
    {"suffix":"H2WN","days":19,"status":"cancelled","locale":"en","code":null,
     "name":"Imane Chraibi","phone":"+212677001122","city":"Tanger",
     "address":"Boulevard Mohammed V, Imm. 45","notes":"",
     "items":[["heavyweight-oversized-tee","XL",1]]}
  ]';
  v_o jsonb;
  v_it jsonb;
  v_id text;
  v_at timestamptz;
  v_subtotal integer;
  v_discount integer;
begin
  for v_o in select * from jsonb_array_elements(v_orders) loop
    v_at := now() - make_interval(days => (v_o ->> 'days')::integer);
    v_id := 'ZZ-' || to_char(v_at at time zone 'Africa/Casablanca', 'YYMMDD') || '-' || (v_o ->> 'suffix');
    continue when exists (select 1 from public.orders where id like 'ZZ-%-' || (v_o ->> 'suffix'));

    select coalesce(sum(p.price * (it ->> 2)::integer), 0) into v_subtotal
    from jsonb_array_elements(v_o -> 'items') it
    join public.products p on p.slug = it ->> 0;
    v_discount := case when v_o ->> 'code' is not null then round(v_subtotal * 0.1)::integer else 0 end;

    insert into public.orders (id, status, subtotal, discount, total, discount_code, customer_name, customer_phone,
                               city, address, notes, locale, created_at, updated_at)
    values (v_id, v_o ->> 'status', v_subtotal, v_discount, v_subtotal - v_discount, v_o ->> 'code',
            v_o ->> 'name', v_o ->> 'phone', v_o ->> 'city', v_o ->> 'address', v_o ->> 'notes',
            v_o ->> 'locale', v_at, v_at);

    for v_it in select * from jsonb_array_elements(v_o -> 'items') loop
      insert into public.order_items (order_id, product_id, product_slug, product_name, image_url, size, unit_price, quantity, created_at)
      select v_id, p.id, p.slug, p.name,
             coalesce((select pi.url from public.product_images pi where pi.product_id = p.id order by pi.position limit 1), ''),
             v_it ->> 1, p.price, (v_it ->> 2)::integer, v_at
      from public.products p where p.slug = v_it ->> 0;
    end loop;
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- Store settings (editable later in /zaza-control/settings)
-- -----------------------------------------------------------------------------
update public.store_settings set
  whatsapp_number = '212646104559',
  announcement = jsonb_build_object(
    'en', 'Free delivery across Morocco on orders over 500 MAD',
    'ar', 'توصيل مجاني في جميع أنحاء المغرب للطلبات فوق 500 درهم'
  ),
  delivery_fee = 30,
  free_delivery_threshold = 500
where id = 1;
