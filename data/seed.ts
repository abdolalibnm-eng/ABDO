import type { DiscountCode, Order, Product } from "@/types";

const img = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

const daysAgo = (days: number, hour = 14) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 12, 0, 0);
  return d.toISOString();
};

export const SEED_PRODUCTS: Product[] = [
  {
    id: "prd_tee_heavy",
    slug: "heavyweight-oversized-tee",
    name: { en: "Heavyweight Oversized Tee", ar: "تيشيرت أوفرسايز ثقيل" },
    description: {
      en: "Our foundation piece. A 300 GSM boxy tee with dropped shoulders, a thick ribbed collar and a slightly cropped body that sits clean over cargos or denim.",
      ar: "القطعة الأساسية في مجموعتنا. تيشيرت بقصة مربعة بوزن 300 غرام، أكتاف منخفضة، ياقة مضلعة سميكة وطول قصير قليلاً يناسب الكارغو أو الجينز.",
    },
    fabric: {
      en: "100% combed cotton jersey, 300 GSM. Pre-shrunk and garment-washed.",
      ar: "قطن ممشط 100٪، 300 غرام. معالج ضد الانكماش ومغسول بعد الخياطة.",
    },
    fit: {
      en: "Oversized, boxy fit. Model is 183 cm and wears size L. Size down for a regular fit.",
      ar: "قصة واسعة ومربعة. العارض طوله 183 سم ويرتدي مقاس L. اختر مقاساً أصغر لقصة عادية.",
    },
    care: {
      en: "Machine wash cold inside out. Do not tumble dry. Iron on low heat.",
      ar: "غسيل بالماء البارد مقلوباً. لا تستعمل المجفف. كيّ على حرارة منخفضة.",
    },
    category: "tops",
    price: 249,
    images: [img("1521572163474-6864f9cf17ab"), img("1581655353564-df123a1eb820")],
    stock: { S: 5, M: 8, L: 6, XL: 4 },
    isActive: true,
    isFeatured: true,
    createdAt: daysAgo(40),
  },
  {
    id: "prd_hoodie_essential",
    slug: "essential-hoodie",
    name: { en: "Essential Hoodie", ar: "هودي إيسنشال" },
    description: {
      en: "A heavyweight brushed-back fleece hoodie with a double-layer hood, kangaroo pocket and ribbed cuffs. Built to be worn daily for years.",
      ar: "هودي من الصوف المبطن الثقيل بقلنسوة مزدوجة، جيب أمامي وأكمام مضلعة. مصمم ليُلبس يومياً لسنوات.",
    },
    fabric: {
      en: "80% cotton, 20% polyester brushed fleece, 450 GSM.",
      ar: "80٪ قطن، 20٪ بوليستر، صوف مبطن 450 غرام.",
    },
    fit: {
      en: "Relaxed fit with dropped shoulders. True to size.",
      ar: "قصة مريحة بأكتاف منخفضة. المقاس مطابق.",
    },
    care: {
      en: "Machine wash cold with similar colours. Lay flat to dry.",
      ar: "غسيل بالماء البارد مع ألوان مشابهة. يجفف مفروداً.",
    },
    category: "tops",
    price: 449,
    compareAtPrice: 529,
    images: [img("1556821840-3a63f95609a7"), img("1620799140408-edc6dcb6d633")],
    stock: { S: 0, M: 4, L: 7, XL: 3 },
    isActive: true,
    isFeatured: true,
    createdAt: daysAgo(30),
  },
  {
    id: "prd_hoodie_zip",
    slug: "zip-hoodie",
    name: { en: "Full-Zip Hoodie", ar: "هودي بسحاب كامل" },
    description: {
      en: "A structured full-zip hoodie with a matte metal two-way zipper, hidden phone pocket and a clean, label-free finish.",
      ar: "هودي بسحاب كامل معدني مطفي باتجاهين، جيب مخفي للهاتف وتشطيب نظيف بدون شعارات.",
    },
    fabric: {
      en: "100% cotton loopback terry, 420 GSM.",
      ar: "قطن 100٪ تيري، 420 غرام.",
    },
    fit: {
      en: "Regular fit, slightly boxy through the body.",
      ar: "قصة عادية، مربعة قليلاً على مستوى الجسم.",
    },
    care: {
      en: "Close the zipper before washing. Machine wash cold, do not bleach.",
      ar: "أغلق السحاب قبل الغسيل. غسيل بالماء البارد، بدون مبيض.",
    },
    category: "tops",
    price: 499,
    images: [img("1578587018452-892bacefd3f2"), img("1509942774463-acf339cf87d5")],
    stock: { S: 1, M: 1, L: 0, XL: 0 },
    isActive: true,
    isFeatured: true,
    createdAt: daysAgo(12),
  },
  {
    id: "prd_cargo",
    slug: "cargo-pants",
    name: { en: "Utility Cargo Pants", ar: "سروال كارغو" },
    description: {
      en: "Wide-leg cargo pants with articulated knees, bellowed side pockets and adjustable drawcord hems so you can wear them straight or stacked.",
      ar: "سروال كارغو واسع بركب مفصلة، جيوب جانبية واسعة وأطراف قابلة للتعديل لتلبسه مستقيماً أو مجمّعاً.",
    },
    fabric: {
      en: "100% cotton ripstop, 280 GSM.",
      ar: "قطن 100٪ ريبستوب، 280 غرام.",
    },
    fit: {
      en: "Relaxed straight leg, mid rise. True to size.",
      ar: "قصة مستقيمة مريحة، خصر متوسط. المقاس مطابق.",
    },
    care: {
      en: "Machine wash cold. Tumble dry low. Do not dry clean.",
      ar: "غسيل بالماء البارد. تجفيف على حرارة منخفضة. لا تنظيف جاف.",
    },
    category: "bottoms",
    price: 399,
    images: [img("1552902865-b72c031ac5ea"), img("1624378439575-d8705ad7ae80")],
    stock: { S: 6, M: 9, L: 5, XL: 4 },
    isActive: true,
    isFeatured: false,
    createdAt: daysAgo(25),
  },
  {
    id: "prd_sweatpants",
    slug: "relaxed-sweatpants",
    name: { en: "Relaxed Sweatpants", ar: "سروال رياضي مريح" },
    description: {
      en: "Heavy fleece sweatpants with an elasticated waistband, deep side pockets and ribbed cuffs. Made to match the Essential Hoodie.",
      ar: "سروال رياضي من الصوف الثقيل بخصر مطاطي، جيوب جانبية عميقة وأطراف مضلعة. مصمم ليتناسق مع هودي إيسنشال.",
    },
    fabric: {
      en: "80% cotton, 20% polyester brushed fleece, 420 GSM.",
      ar: "80٪ قطن، 20٪ بوليستر، صوف مبطن 420 غرام.",
    },
    fit: {
      en: "Relaxed fit with a tapered ankle.",
      ar: "قصة مريحة تضيق عند الكاحل.",
    },
    care: {
      en: "Machine wash cold inside out. Lay flat to dry.",
      ar: "غسيل بالماء البارد مقلوباً. يجفف مفروداً.",
    },
    category: "bottoms",
    price: 349,
    images: [img("1588117305388-c2631a279f82"), img("1594633312681-425c7b97ccd1")],
    stock: { S: 3, M: 5, L: 4, XL: 2 },
    isActive: true,
    isFeatured: true,
    createdAt: daysAgo(18),
  },
  {
    id: "prd_jacket_tech",
    slug: "technical-jacket",
    name: { en: "Technical Shell Jacket", ar: "جاكيت تقني" },
    description: {
      en: "A water-repellent shell with taped seams, a stowable hood and four utility pockets. Light enough for spring, protective enough for a rainy Tanger winter.",
      ar: "جاكيت مقاوم للماء بخياطة مختومة، قلنسوة قابلة للطي وأربعة جيوب عملية. خفيف للربيع ومحمي بما يكفي لشتاء طنجة الممطر.",
    },
    fabric: {
      en: "100% nylon with DWR coating. Mesh lining.",
      ar: "نايلون 100٪ مع طبقة مقاومة للماء. بطانة شبكية.",
    },
    fit: {
      en: "Regular fit, room for a hoodie underneath.",
      ar: "قصة عادية، تتسع لهودي تحتها.",
    },
    care: {
      en: "Hand wash cold. Hang dry away from direct heat.",
      ar: "غسيل يدوي بالماء البارد. يجفف معلقاً بعيداً عن الحرارة.",
    },
    category: "outerwear",
    price: 699,
    images: [img("1548883354-94bcfe321cbb"), img("1544022613-e87ca75a784a")],
    stock: { S: 0, M: 0, L: 0, XL: 0 },
    isActive: true,
    isFeatured: false,
    createdAt: daysAgo(35),
  },
  {
    id: "prd_bomber",
    slug: "bomber-jacket",
    name: { en: "Satin Bomber Jacket", ar: "جاكيت بومبر" },
    description: {
      en: "A lightly padded bomber with a satin face, ribbed collar and cuffs, and a utility sleeve pocket. The finishing layer of the collection.",
      ar: "جاكيت بومبر مبطن بخفة بواجهة ساتان، ياقة وأكمام مضلعة وجيب عملي على الكم. الطبقة الأخيرة في المجموعة.",
    },
    fabric: {
      en: "Shell: 100% polyester satin. Fill: 100% recycled polyester.",
      ar: "الخارج: ساتان بوليستر 100٪. الحشو: بوليستر معاد تدويره 100٪.",
    },
    fit: {
      en: "Boxy fit, cropped at the waist. True to size.",
      ar: "قصة مربعة، قصيرة عند الخصر. المقاس مطابق.",
    },
    care: {
      en: "Dry clean only.",
      ar: "تنظيف جاف فقط.",
    },
    category: "outerwear",
    price: 799,
    compareAtPrice: 949,
    images: [img("1591047139829-d91aecb6caea"), img("1551028719-00167b16eac5")],
    stock: { S: 2, M: 3, L: 2, XL: 1 },
    isActive: true,
    isFeatured: true,
    createdAt: daysAgo(8),
  },
  {
    id: "prd_cap",
    slug: "washed-cap",
    name: { en: "Washed Six-Panel Cap", ar: "كاسكيت مغسولة" },
    description: {
      en: "An unstructured six-panel cap in pigment-washed cotton twill with a curved brim and a brass strap closure.",
      ar: "كاسكيت بست قطع من قماش التويل القطني المغسول، حافة مقوسة وإبزيم نحاسي قابل للتعديل.",
    },
    fabric: {
      en: "100% cotton twill, pigment washed.",
      ar: "تويل قطني 100٪، مغسول بالصبغة.",
    },
    fit: {
      en: "S and M fit 55-57 cm, L and XL fit 59-61 cm. Adjustable strap.",
      ar: "S و M تناسب 55-57 سم، L و XL تناسب 59-61 سم. حزام قابل للتعديل.",
    },
    care: {
      en: "Spot clean only. Reshape while damp.",
      ar: "تنظيف موضعي فقط. أعد تشكيلها وهي رطبة.",
    },
    category: "accessories",
    price: 149,
    images: [img("1521369909029-2afed882baee"), img("1588850561407-ed78c282e89b")],
    stock: { S: 4, M: 6, L: 6, XL: 3 },
    isActive: true,
    isFeatured: false,
    createdAt: daysAgo(20),
  },
];

export const SEED_DISCOUNTS: DiscountCode[] = [
  {
    code: "ZAZA10",
    type: "percent",
    value: 10,
    isActive: true,
    usageCount: 1,
    createdAt: daysAgo(45),
  },
];

const snapshot = (slug: string, size: "S" | "M" | "L" | "XL", quantity: number) => {
  const p = SEED_PRODUCTS.find((x) => x.slug === slug);
  if (!p) throw new Error(`Seed product ${slug} missing`);
  return {
    productId: p.id,
    slug: p.slug,
    name: p.name,
    image: p.images[0] ?? "",
    size,
    price: p.price,
    quantity,
  };
};

const idDate = (iso: string) => {
  const d = new Date(iso);
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
};

function seedOrder(
  suffix: string,
  days: number,
  status: Order["status"],
  items: ReturnType<typeof snapshot>[],
  customer: Order["customer"],
  locale: Order["locale"],
  discountCode?: string,
): Order {
  const createdAt = daysAgo(days, 11 + days % 8);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const discount = discountCode ? Math.round(subtotal * 0.1) : 0;
  return {
    id: `ZZ-${idDate(createdAt)}-${suffix}`,
    items,
    subtotal,
    discount,
    total: subtotal - discount,
    discountCode,
    customer,
    status,
    locale,
    paymentMethod: "cod",
    createdAt,
    updatedAt: createdAt,
  };
}

/** Built lazily so relative dates are computed when the store is first seeded. */
export function buildSeedOrders(): Order[] {
  return [
    seedOrder(
      "K7QM",
      1,
      "pending",
      [snapshot("essential-hoodie", "L", 1), snapshot("relaxed-sweatpants", "L", 1)],
      {
        fullName: "Yassine El Amrani",
        phone: "+212661234567",
        city: "Casablanca",
        address: "24 Rue Ibnou Majid, Maârif",
        notes: "Call before delivery please",
      },
      "en",
    ),
    seedOrder(
      "P3XD",
      4,
      "confirmed",
      [snapshot("heavyweight-oversized-tee", "M", 2), snapshot("washed-cap", "M", 1)],
      {
        fullName: "سلمى بناني",
        phone: "+212712345678",
        city: "Rabat",
        address: "حي أكدال، شارع فال ولد عمير، رقم 12",
        notes: "",
      },
      "ar",
      "ZAZA10",
    ),
    seedOrder(
      "B9RT",
      11,
      "delivered",
      [snapshot("bomber-jacket", "M", 1), snapshot("cargo-pants", "M", 1)],
      {
        fullName: "Omar Tazi",
        phone: "+212650987654",
        city: "Marrakech",
        address: "Résidence Al Majd, Gueliz, Apt 7",
        notes: "",
      },
      "en",
    ),
    seedOrder(
      "H2WN",
      19,
      "cancelled",
      [snapshot("heavyweight-oversized-tee", "XL", 1)],
      {
        fullName: "Imane Chraibi",
        phone: "+212677001122",
        city: "Tanger",
        address: "Boulevard Mohammed V, Imm. 45",
        notes: "",
      },
      "en",
    ),
  ];
}
