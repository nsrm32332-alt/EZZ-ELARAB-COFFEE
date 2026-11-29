import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  AdminRole,
  AdminUser,
  Category,
  Coupon,
  CustomerUser,
  DashboardStats,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductWeightOption,
  PromoBanner,
  RoasterySettings,
  SiteContent,
} from '../types/store.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'ezz_elarab.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'manager',
    password_hash TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    price REAL NOT NULL,
    original_price REAL,
    discount_percent INTEGER NOT NULL DEFAULT 0,
    weight TEXT NOT NULL DEFAULT '250 جرام',
    weights_json TEXT NOT NULL DEFAULT '[]',
    bean_type TEXT NOT NULL DEFAULT 'أرابيكا مختارة',
    roast_level TEXT NOT NULL DEFAULT 'وسط',
    roasting_notes TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    gallery_json TEXT NOT NULL DEFAULT '[]',
    stock_qty INTEGER NOT NULL DEFAULT 50,
    is_available INTEGER NOT NULL DEFAULT 1,
    is_bestseller INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT,
    governorate TEXT NOT NULL DEFAULT 'الجيزة',
    area TEXT NOT NULL DEFAULT '',
    address_details TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    governorate TEXT NOT NULL,
    area TEXT NOT NULL,
    address_details TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    items_json TEXT NOT NULL,
    subtotal REAL NOT NULL,
    shipping_cost REAL NOT NULL DEFAULT 0,
    discount_amount REAL NOT NULL DEFAULT 0,
    coupon_code TEXT,
    total REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL DEFAULT 'percent',
    discount_value REAL NOT NULL,
    min_order_amount REAL NOT NULL DEFAULT 0,
    expires_at TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    usage_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS promo_banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    discount_badge TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    link_category_id INTEGER,
    is_active INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS site_content (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS roastery_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    brand_name TEXT NOT NULL,
    brand_en TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp_number TEXT NOT NULL,
    address TEXT NOT NULL,
    working_hours TEXT NOT NULL,
    shipping_cost REAL NOT NULL DEFAULT 50,
    free_shipping_threshold REAL NOT NULL DEFAULT 800,
    min_order_amount REAL NOT NULL DEFAULT 100,
    map_embed_url TEXT NOT NULL DEFAULT '',
    facebook_url TEXT NOT NULL DEFAULT '',
    instagram_url TEXT NOT NULL DEFAULT '',
    tiktok_url TEXT NOT NULL DEFAULT '',
    products_per_row INTEGER NOT NULL DEFAULT 3,
    show_out_of_stock INTEGER NOT NULL DEFAULT 1
  );
`);

// Safe migration if orders table was created before customer_id existed
const orderCols = db.prepare('PRAGMA table_info(orders)').all() as { name: string }[];
if (!orderCols.some((col) => col.name === 'customer_id')) {
  db.exec('ALTER TABLE orders ADD COLUMN customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;');
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  logoUrl: '/assets/aistudio/logo-enhanced-dark-brown-cream-gold_10d421dc.png',
  heroImageUrl: '/src/assets/images/hero_luxury_roastery_cinematic_1795912333460.jpg',
  heroBrandLabel: 'عز العرب',
  heroTitle: 'عبق التحميص الأصيل ومذاق يليق بذوقك',
  heroDescription: 'اختار مذاقك المفضل واستمتع بأجود أنواع البن المحمص بعناية.',
  heroPrimaryCta: 'تسوق الآن',
  heroSecondaryCta: 'استكشف منتجاتنا',
  bestsellersTitle: 'الأكثر مبيعًا',
  bestsellersSubtitle: 'خلطات يطلبها عشاق القهوة الأصيلة يوميًا لطعمها الثابت ووشها الغني',
  featuredTitle: 'منتجاتنا المميزة',
  featuredSubtitle: 'إصدارات مختارة بعناية من أجود المحاصيل العالمية والمحمصة على أصولها',
  categoriesTitle: 'أقسام المحمصة',
  categoriesSubtitle: 'تنوع متكامل يلبّي كل ذوق، من التحويجة المصرية الأصيلة إلى الإسبريسو الداكن',
  offersTitle: 'عروض وخصومات عز العرب',
  offersSubtitle: 'باقات التوفير والخصومات الموسمية على خلطاتنا الطازجة',
  whyChooseTitle: 'لماذا تختار عز العرب؟',
  whyChooseSubtitle: 'توازن دقيق بين جودة الحبة الخضراء، خبرة التحميص البطيء، وطزاجة الطحن عند الطلب',
  whyChooseItems: [
    {
      title: 'انتقاء الحبوب الخضراء',
      description: 'نستورد أجود محاصيل الأرابيكا والروبوستا المختارة من البرازيل وكولومبيا وإثيوبيا واليمن لضمان نقاء النكهة.',
      metric: '١٠٠٪ محاصيل درجة أولى',
    },
    {
      title: 'تحميص يومي طازج',
      description: 'تُحمّص الدفعات يوميًا بدرجات حرارة مضبوطة تحفظ الزيوت العطرية وتمنح كل فنجان وشًا كثيفًا ومذاقًا متوازنًا.',
      metric: 'دفعات صغيرة يومية',
    },
    {
      title: 'تحويجة مصرية متوارثة',
      description: 'نستخدم حبهان أخضر فاخر وجوزة الطيب والقرنفل بنسب موزونة دون أي إضافات صناعية أو مواد مالئة.',
      metric: 'بهارات طبيعية ١٠٠٪',
    },
    {
      title: 'تغليف محكم يحفظ الطعم',
      description: 'تُعبأ العبوات فور التبريد في أكياس مزودة بصمام أمان يحفظ الرائحة الطازجة حتى آخر ملعقة.',
      metric: 'توصيل لجميع المحافظات',
    },
  ],
  roastingTitle: 'مراحل تحميص البن في عز العرب',
  roastingSubtitle: 'رحلة علمية وحرفية دقيقة تحوّل الحبة الخضراء إلى كوب قهوة استثنائي',
  roastingImageUrl: '/src/assets/images/story_roasting_craft_1795874741860.jpg',
  roastingStages: [
    {
      step: '٠١',
      title: 'الفرز والاختبار الرطوبي',
      temperature: '٢٢°م',
      description: 'فحص حجم الحبوب الخضراء ونسبة الرطوبة واستبعاد أي شوائب قبل دخول الحماصة.',
    },
    {
      step: '٠٢',
      title: 'التجفيف والتحول الذهبي',
      temperature: '١٦٠°م',
      description: 'تبخر الرطوبة تدريجيًا وتحول لون الحبوب إلى الأصفر الذهبي مع انبعاث رائحة الخبز المحمص.',
    },
    {
      step: '٠٣',
      title: 'التحمير وتطور النكهات',
      temperature: '١٩٨°م — ٢١٥°م',
      description: 'لحظة الفرقعة الأولى وتكوين الكراميل الطبيعي حسب درجة التحميص المطلوبة (فاتح، وسط، غامق).',
    },
    {
      step: '٠٤',
      title: 'التبريد السريع والطحن',
      temperature: '٢٥°م',
      description: 'تبريد هوائي فوري لإيقاف التحميص وتثبيت الزيوت العطرية ثم الطحن الناعم حسب نوع التحضير.',
    },
  ],
  testimonialsTitle: 'آراء عملائنا',
  testimonialsSubtitle: 'ثقة عملائنا في المنصورية وجميع أنحاء مصر هي مقياس جودة كل فنجان',
  testimonials: [
    {
      name: 'أحمد عبد الرحمن',
      role: 'صاحب كافيه',
      city: 'الجيزة',
      quote: 'التحويجة الخاصة في عز العرب لا تتغير مع الوقت، والوش يطلع متماسك ورائحة الحبهان طبيعية جدًا.',
      productBought: 'بن عز العرب المحوج الملكي',
    },
    {
      name: 'مريم محمود',
      role: 'مهندسة معمارية',
      city: 'الشيخ زايد',
      quote: 'جربت القهوة الفرنساوي بالبندق والإسبريسو الغامق، التغليف ممتاز والقهوة تصل طازجة كأنها مطحونة للتو.',
      productBought: 'قهوة فرنساوي بالبندق المحمص',
    },
    {
      name: 'كريم السعيد',
      role: 'عميل دائم',
      city: 'المنصورية',
      quote: 'أفضل محمصة في المنطقة من حيث الأمانة في الخامات، البن السادة الوسط طعمه نظيف بدون مرارة زائدة.',
      productBought: 'بن سادة كلاسيك تحميص وسط',
    },
  ],
  aboutTitle: 'حكاية محمصة عز العرب',
  aboutLead: 'شغف بالقهوة الأصيلة يمتد من انتقاء الحبة الخضراء وحتى صب الفنجان الأول في صباحك.',
  aboutBody:
    'في قلب المنصورية، وُلدت محمصة عز العرب برؤية واضحة: إعادة تقديم القهوة المصرية والشرقية والعالمية بأعلى معايير النقاء والحرفية. نحن نؤمن أن فنجان القهوة الجيد ليس رفاهية عابرة، بل طقس يومي يستحق خامات صادقة وتحميصًا منضبطًا لا يقبل المساومة.',
  aboutPillars: [
    {
      title: 'جودة البن والمصدر',
      body: 'نتعامل مع موردين معتمدين لأفضل مزارع البن في البرازيل وكولومبيا وإثيوبيا، ونختار الحبوب عالية الكثافة الخالية من العيوب.',
    },
    {
      title: 'خبرة التحميص المتقن',
      body: 'نعتمد منحنيات تحميص مخصصة لكل خلطة؛ فالبن الفاتح يحتاج حرارة لطيفة تبرز الحمضية الزهرية، بينما يأخذ الغامق وقته لإبراز الشوكولاتة الداكنة.',
    },
    {
      title: 'نقاء التحويجة والبهارات',
      body: 'تُطحن التوابل طازجة عند تجهيز كل دفعة من البن المحوج، باستخدام هيل أخضر فاخر وقرفة وجوزة الطيب بنسب مدروسة.',
    },
    {
      title: 'الاهتمام بالتفاصيل والتوصيل',
      body: 'من درجة نعومة الطحن المناسبة للكنكة أو ماكينة الإسبريسو إلى التغليف المحكم ومتابعة الطلب حتى باب منزلك.',
    },
  ],
  showBestsellers: true,
  showFeatured: true,
  showCategories: true,
  showOffers: true,
  showWhyChoose: true,
  showRoastingStages: true,
  showTestimonials: true,
};

function seedInitialData() {
  const settingsCount = db.prepare('SELECT COUNT(*) AS cnt FROM roastery_settings').get() as { cnt: number };
  if (settingsCount.cnt === 0) {
    db.prepare(`
      INSERT INTO roastery_settings (
        id, brand_name, brand_en, phone, whatsapp_number, address, working_hours,
        shipping_cost, free_shipping_threshold, min_order_amount,
        map_embed_url, facebook_url, instagram_url, tiktok_url,
        products_per_row, show_out_of_stock
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'عز العرب',
      'EZZ ELARAB COFFEE',
      '01141603808',
      '201141603808',
      'المنصورية، الطريق العمومي، أمام سامي عنبر',
      'يومياً من ٩ صباحاً حتى ١٢ منتصف الليل',
      50,
      800,
      100,
      'https://maps.google.com/maps?q=%D8%A7%D9%84%D9%85%D9%86%D8%B5%D9%88%D8%B1%D9%8A%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9&t=&z=14&ie=UTF8&iwloc=&output=embed',
      'https://facebook.com',
      'https://instagram.com',
      'https://tiktok.com',
      3,
      1
    );
  }

  const contentCount = db.prepare('SELECT COUNT(*) AS cnt FROM site_content').get() as { cnt: number };
  if (contentCount.cnt === 0) {
    db.prepare('INSERT INTO site_content (key, value_json) VALUES (?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_SITE_CONTENT)
    );
  }

  const catCount = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number };
  if (catCount.cnt === 0) {
    const initialCategories = [
      {
        name: 'بن محوج',
        slug: 'spiced-coffee',
        description: 'تحويجة مصرية أصلية بالحبهان وجوزة الطيب والقرنفل',
        imageUrl: '/src/assets/images/product_spiced_turkish_1795874739994.jpg',
        sortOrder: 1,
      },
      {
        name: 'بن سادة',
        slug: 'plain-coffee',
        description: 'بن صافي ١٠٠٪ بدون إضافات لعشاق مذاق القهوة النقي',
        imageUrl: '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        sortOrder: 2,
      },
      {
        name: 'قهوة تركي',
        slug: 'turkish-coffee',
        description: 'طحن فائق النعومة لوش كثيف وقوام مخملي أصيل',
        imageUrl: '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        sortOrder: 3,
      },
      {
        name: 'قهوة فرنساوي',
        slug: 'french-coffee',
        description: 'خلطات كريمية غنية بالبندق المحمص والشوكولاتة',
        imageUrl: '/src/assets/images/product_french_hazelnut_1795874740684.jpg',
        sortOrder: 4,
      },
      {
        name: 'قهوة إسبريسو',
        slug: 'espresso-coffee',
        description: 'تحميص إيطالي متوازن لكريما ذهبية ونكهة مركزة',
        imageUrl: '/src/assets/images/product_espresso_blend_1795874741584.jpg',
        sortOrder: 5,
      },
      {
        name: 'بن فاتح',
        slug: 'light-roast',
        description: 'تحميص هادئ يبرز النكهات الفاكهية والرائحة الزكية',
        imageUrl: '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        sortOrder: 6,
      },
      {
        name: 'بن غامق',
        slug: 'dark-roast',
        description: 'تحميص داكن بقوام قوي ونكهة شوكولاتة محمصة',
        imageUrl: '/src/assets/images/product_espresso_blend_1795874741584.jpg',
        sortOrder: 7,
      },
      {
        name: 'خلطات عز العرب',
        slug: 'ezz-elarab-blends',
        description: 'تركيبات حصرية من ابتكار خبراء التحميص في عز العرب',
        imageUrl: '/src/assets/images/hero_ezz_elarab_roastery_1795874739329.jpg',
        sortOrder: 8,
      },
      {
        name: 'عروض خاصة',
        slug: 'special-offers',
        description: 'باقات التوفير والخصومات الحصرية على مختارات المحمصة',
        imageUrl: '/src/assets/images/story_roasting_craft_1795874741860.jpg',
        sortOrder: 9,
      },
    ];

    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    for (const c of initialCategories) {
      insertCat.run(c.name, c.slug, c.description, c.imageUrl, c.sortOrder);
    }

    const catMap = new Map<string, number>();
    const rows = db.prepare('SELECT id, slug FROM categories').all() as { id: number; slug: string }[];
    for (const row of rows) {
      catMap.set(row.slug, row.id);
    }

    const initialProducts = [
      {
        categorySlug: 'spiced-coffee',
        name: 'بن عز العرب المحوج الملكي',
        slug: 'ezz-royal-spiced',
        description:
          'توليفة عز العرب الأشهر من بن الأرابيكا البرازيلي والحبشي مع تحويجة طبيعية غنية بالحبهان الأخضر الفاخر وجوزة الطيب والقرنفل المطحون طازجًا.',
        price: 225,
        originalPrice: 260,
        weight: '250 جرام',
        weights: [
          { label: '100 جرام', price: 95, originalPrice: 110 },
          { label: '250 جرام', price: 225, originalPrice: 260 },
          { label: '500 جرام', price: 430, originalPrice: 500 },
          { label: '1 كيلو', price: 820, originalPrice: 950 },
        ],
        beanType: 'أرابيكا برازيلي وإثيوبي مع توابل طبيعية',
        roastLevel: 'وسط',
        roastingNotes: 'تحميص بطيء على حرارة ٢٠٥°م لمدة ١٤ دقيقة يمنح وشًا ذهبيًا كثيفًا ورائحة هيل واضحة.',
        imageUrl: '/src/assets/images/product_spiced_turkish_1795874739994.jpg',
        gallery: [
          '/src/assets/images/product_spiced_turkish_1795874739994.jpg',
          '/src/assets/images/hero_ezz_elarab_roastery_1795874739329.jpg',
        ],
        stockQty: 120,
        isBestseller: 1,
        isFeatured: 1,
        sortOrder: 1,
      },
      {
        categorySlug: 'plain-coffee',
        name: 'بن سادة كلاسيك تحميص وسط',
        slug: 'classic-plain-medium',
        description:
          'بن نقي ١٠٠٪ متوازن القوام والحمضية، يمنحك طعم القهوة الكلاسيكية الأصيلة برغوة ناعمة دون أي إضافات.',
        price: 195,
        originalPrice: null,
        weight: '250 جرام',
        weights: [
          { label: '100 جرام', price: 85, originalPrice: null },
          { label: '250 جرام', price: 195, originalPrice: null },
          { label: '500 جرام', price: 375, originalPrice: null },
          { label: '1 كيلو', price: 720, originalPrice: null },
        ],
        beanType: 'أرابيكا برازيلي سانتوس',
        roastLevel: 'وسط',
        roastingNotes: 'إيحاءات المكسرات المحمصة والكاكاو مع مرارة لطيفة جدًا ونهاية نظيفة.',
        imageUrl: '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        gallery: [
          '/src/assets/images/product_plain_arabic_1795874740017.jpg',
          '/src/assets/images/story_roasting_craft_1795874741860.jpg',
        ],
        stockQty: 150,
        isBestseller: 1,
        isFeatured: 1,
        sortOrder: 2,
      },
      {
        categorySlug: 'french-coffee',
        name: 'قهوة فرنساوي بالبندق المحمص',
        slug: 'french-roasted-hazelnut',
        description:
          'مزيج ناعم من البن الأرابيكا الفاتح مع خلاصة البندق المحمص والكريمة المخملية لتحضير فنجان قهوة فرنساوي دافئ ومثالي.',
        price: 210,
        originalPrice: 245,
        weight: '250 جرام',
        weights: [
          { label: '100 جرام', price: 90, originalPrice: 105 },
          { label: '250 جرام', price: 210, originalPrice: 245 },
          { label: '500 جرام', price: 400, originalPrice: 470 },
          { label: '1 كيلو', price: 760, originalPrice: 890 },
        ],
        beanType: 'أرابيكا كولومبي مع نكهة البندق الطبيعي',
        roastLevel: 'فاتح',
        roastingNotes: 'قوام حريري غني وإيحاءات البندق والكاراميل، مثالية مع الحليب أو الماء.',
        imageUrl: '/src/assets/images/product_french_hazelnut_1795874740684.jpg',
        gallery: [
          '/src/assets/images/product_french_hazelnut_1795874740684.jpg',
          '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        ],
        stockQty: 85,
        isBestseller: 1,
        isFeatured: 1,
        sortOrder: 3,
      },
      {
        categorySlug: 'espresso-coffee',
        name: 'إسبريسو عز العرب الإيطالي',
        slug: 'italian-espresso-blend',
        description:
          'خلطة إسبريسو احترافية بنسبة ٨٠٪ أرابيكا و٢٠٪ روبوستا هندي مغسول لتكوين طبقة كريما سميكة وقوام شوكولاتي مركز.',
        price: 295,
        originalPrice: 340,
        weight: '250 جرام',
        weights: [
          { label: '250 جرام', price: 295, originalPrice: 340 },
          { label: '500 جرام', price: 560, originalPrice: 640 },
          { label: '1 كيلو', price: 1080, originalPrice: 1220 },
        ],
        beanType: 'أرابيكا كولومبي وبرازيلي + روبوستا فاخر',
        roastLevel: 'غامق',
        roastingNotes: 'متوفرة حبوب كاملة أو مطحونة لماكينة الإسبريسو والموكا بوت بإيحاءات الشوكولاتة الداكنة.',
        imageUrl: '/src/assets/images/product_espresso_blend_1795874741584.jpg',
        gallery: [
          '/src/assets/images/product_espresso_blend_1795874741584.jpg',
          '/src/assets/images/hero_ezz_elarab_roastery_1795874739329.jpg',
        ],
        stockQty: 75,
        isBestseller: 1,
        isFeatured: 1,
        sortOrder: 4,
      },
      {
        categorySlug: 'turkish-coffee',
        name: 'قهوة تركي سوبر وش ذهبي',
        slug: 'turkish-super-crema',
        description:
          'طحن ميكروني فائق النعومة يذوب بتجانس تام على نار هادئة ليمنحك فنجان قهوة تركية أصيلة بسمك وش مثالي.',
        price: 205,
        originalPrice: null,
        weight: '250 جرام',
        weights: [
          { label: '100 جرام', price: 88, originalPrice: null },
          { label: '250 جرام', price: 205, originalPrice: null },
          { label: '500 جرام', price: 390, originalPrice: null },
          { label: '1 كيلو', price: 750, originalPrice: null },
        ],
        beanType: 'أرابيكا برازيلي وكولومبي',
        roastLevel: 'وسط',
        roastingNotes: 'تحميص متجانس يوازن بين الحلاوة الطبيعية والقوام المخملي في الكنكة.',
        imageUrl: '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        gallery: ['/src/assets/images/product_plain_arabic_1795874740017.jpg'],
        stockQty: 110,
        isBestseller: 0,
        isFeatured: 1,
        sortOrder: 5,
      },
      {
        categorySlug: 'light-roast',
        name: 'بن فاتح إثيوبي ييرجاشيف',
        slug: 'ethiopian-light-roast',
        description:
          'تحميص فاتح يحافظ على النكهات العطرية الزاهية للحبوب الإثيوبية مع لمسة حمضية فاكهية راقية لمحبي القهوة الخفيفة.',
        price: 255,
        originalPrice: null,
        weight: '250 جرام',
        weights: [
          { label: '250 جرام', price: 255, originalPrice: null },
          { label: '500 جرام', price: 485, originalPrice: null },
          { label: '1 كيلو', price: 930, originalPrice: null },
        ],
        beanType: 'أرابيكا إثيوبي ١٠٠٪',
        roastLevel: 'فاتح',
        roastingNotes: 'إيحاءات الياسمين والخوخ والحمضيات اللطيفة مع نهاية حلوة.',
        imageUrl: '/src/assets/images/product_plain_arabic_1795874740017.jpg',
        gallery: ['/src/assets/images/product_plain_arabic_1795874740017.jpg'],
        stockQty: 60,
        isBestseller: 0,
        isFeatured: 0,
        sortOrder: 6,
      },
      {
        categorySlug: 'dark-roast',
        name: 'بن غامق مزدوج القوة',
        slug: 'double-dark-roast',
        description:
          'تحميص غامق عميق لمحبي القهوة القوية والتركيز العالي في كل رشفة، مع لمسة مدخنة ونكهة كاكاو داكن.',
        price: 215,
        originalPrice: 240,
        weight: '250 جرام',
        weights: [
          { label: '100 جرام', price: 92, originalPrice: 105 },
          { label: '250 جرام', price: 215, originalPrice: 240 },
          { label: '500 جرام', price: 410, originalPrice: 460 },
          { label: '1 كيلو', price: 790, originalPrice: 880 },
        ],
        beanType: 'أرابيكا وروبوستا منتقاة',
        roastLevel: 'غامق',
        roastingNotes: 'قوام ثقيل وممتلئ، مثالي لجرعة صباحية عالية التركيز.',
        imageUrl: '/src/assets/images/product_espresso_blend_1795874741584.jpg',
        gallery: ['/src/assets/images/product_espresso_blend_1795874741584.jpg'],
        stockQty: 95,
        isBestseller: 0,
        isFeatured: 0,
        sortOrder: 7,
      },
      {
        categorySlug: 'ezz-elarab-blends',
        name: 'خلطة ديوان عز العرب الخاصة',
        slug: 'ezz-diwan-signature',
        description:
          'توليفة المحمصة التوقيعية التي تجمع بين عمق القهوة اليمنية ونعومة الكولومبية مع رشة خفيفة من الهيل والزعفران.',
        price: 280,
        originalPrice: 320,
        weight: '250 جرام',
        weights: [
          { label: '250 جرام', price: 280, originalPrice: 320 },
          { label: '500 جرام', price: 540, originalPrice: 615 },
          { label: '1 كيلو', price: 1020, originalPrice: 1180 },
        ],
        beanType: 'مزيج يمني وكولومبي وبرازيلي خاص',
        roastLevel: 'وسط',
        roastingNotes: 'تجربة فاخرة مصممة خصيصًا للضيافة الراقية والمناسبات.',
        imageUrl: '/src/assets/images/hero_ezz_elarab_roastery_1795874739329.jpg',
        gallery: [
          '/src/assets/images/hero_ezz_elarab_roastery_1795874739329.jpg',
          '/src/assets/images/product_spiced_turkish_1795874739994.jpg',
        ],
        stockQty: 50,
        isBestseller: 1,
        isFeatured: 1,
        sortOrder: 8,
      },
      {
        categorySlug: 'special-offers',
        name: 'بوكس التذوق الملكي (٤ عبوات)',
        slug: 'royal-tasting-box',
        description:
          'مجموعة اقتصادية تضم ٤ عبوات × ٢٥٠ جرام: بن محوج ملكي + بن سادة وسط + قهوة فرنساوي بالبندق + إسبريسو إيطالي.',
        price: 760,
        originalPrice: 935,
        weight: '1 كيلو (4 × 250 جم)',
        weights: [
          { label: '1 كيلو (4 × 250 جم)', price: 760, originalPrice: 935 },
          { label: '2 كيلو (4 × 500 جم)', price: 1450, originalPrice: 1780 },
        ],
        beanType: 'باقة متنوعة من ٤ خلطات',
        roastLevel: 'متنوع',
        roastingNotes: 'أفضل اختيار لتجربة نكهات عز العرب المختلفة أو تقديمها كهدية فاخرة.',
        imageUrl: '/src/assets/images/story_roasting_craft_1795874741860.jpg',
        gallery: [
          '/src/assets/images/story_roasting_craft_1795874741860.jpg',
          '/src/assets/images/product_spiced_turkish_1795874739994.jpg',
          '/src/assets/images/product_french_hazelnut_1795874740684.jpg',
        ],
        stockQty: 40,
        isBestseller: 0,
        isFeatured: 1,
        sortOrder: 9,
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (
        category_id, name, slug, description, price, original_price, discount_percent,
        weight, weights_json, bean_type, roast_level, roasting_notes,
        image_url, gallery_json, stock_qty, is_available, is_bestseller, is_featured, is_active, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?)
    `);

    for (const p of initialProducts) {
      const catId = catMap.get(p.categorySlug) ?? 1;
      const discountPercent =
        p.originalPrice && p.originalPrice > p.price
          ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
          : 0;
      insertProd.run(
        catId,
        p.name,
        p.slug,
        p.description,
        p.price,
        p.originalPrice,
        discountPercent,
        p.weight,
        JSON.stringify(p.weights),
        p.beanType,
        p.roastLevel,
        p.roastingNotes,
        p.imageUrl,
        JSON.stringify(p.gallery),
        p.stockQty,
        p.isBestseller,
        p.isFeatured,
        p.sortOrder
      );
    }
  }

  const couponCount = db.prepare('SELECT COUNT(*) AS cnt FROM coupons').get() as { cnt: number };
  if (couponCount.cnt === 0) {
    db.prepare(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, expires_at, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    ).run('EZZ10', 'percent', 10, 200, '2027-12-31');
    db.prepare(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, expires_at, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    ).run('ARAB50', 'fixed', 50, 450, '2027-12-31');
  }

  const bannerCount = db.prepare('SELECT COUNT(*) AS cnt FROM promo_banners').get() as { cnt: number };
  if (bannerCount.cnt === 0) {
    const specialCat = db.prepare("SELECT id FROM categories WHERE slug = 'special-offers'").get() as
      | { id: number }
      | undefined;
    const spicedCat = db.prepare("SELECT id FROM categories WHERE slug = 'spiced-coffee'").get() as
      | { id: number }
      | undefined;
    db.prepare(
      'INSERT INTO promo_banners (title, subtitle, discount_badge, image_url, link_category_id, is_active, sort_order) VALUES (?, ?, ?, ?, ?, 1, 1)'
    ).run(
      'باقة التذوق الملكية — وفر حتى ١٩٪',
      'أربع نكهات أصلية محمصة يوميًا في صندوق واحد فاخر',
      'خصم ١٩٪',
      '/src/assets/images/story_roasting_craft_1795874741860.jpg',
      specialCat?.id ?? null
    );
    db.prepare(
      'INSERT INTO promo_banners (title, subtitle, discount_badge, image_url, link_category_id, is_active, sort_order) VALUES (?, ?, ?, ?, ?, 1, 2)'
    ).run(
      'استخدم كود EZZ10 لخصم ١٠٪ على طلبك',
      'ساري على جميع خلطات البن المحوج والسادة عند الطلب بأكثر من ٢٠٠ ج.م',
      'كود EZZ10',
      '/src/assets/images/product_spiced_turkish_1795874739994.jpg',
      spicedCat?.id ?? null
    );
  }
}

seedInitialData();

function ensureSmoothieSection() {
  let catRow = db.prepare("SELECT id FROM categories WHERE slug = 'smoothie-drinks'").get() as
    | { id: number }
    | undefined;

  if (!catRow) {
    const res = db
      .prepare(
        'INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(
        'مشروبات سموزي',
        'smoothie-drinks',
        'مشروبات سموزي طبيعية ومنعشة بالفواكه الطازجة وسموزي القهوة المثلج',
        '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
        10
      );
    catRow = { id: Number(res.lastInsertRowid) };
  }

  const smoothieProducts = [
    {
      name: 'سموزي مانجو طبيعي',
      slug: 'mango-natural-smoothie',
      description:
        'سموزي مانجو فص طبيعي ١٠٠٪ محضّر من أجود ثمار المانجو الطازجة المثلجة بقوام كريمي ناعم وانتعاش صيفي أصيل دون أي ألوان صناعية.',
      price: 75,
      originalPrice: null as number | null,
      weight: 'وسط (350 مل)',
      weights: [
        { label: 'وسط (350 مل)', price: 75, originalPrice: null },
        { label: 'لارج (500 مل)', price: 95, originalPrice: null },
      ],
      beanType: 'مانجو فص طبيعي مثلج بدون إضافات',
      roastLevel: 'مشروب بارد',
      roastingNotes: 'يُحضر فور الطلب طازجًا وباردًا ليصل إليك بأفضل نكهة وقوام.',
      imageUrl: '/src/assets/images/product_mango_berry_smoothie_1795901394114.jpg',
      gallery: [
        '/src/assets/images/product_mango_berry_smoothie_1795901394114.jpg',
        '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
      ],
      stockQty: 80,
      isBestseller: 1,
      isFeatured: 1,
      sortOrder: 10,
    },
    {
      name: 'سموزي توت وفراولة مثلج',
      slug: 'berry-strawberry-smoothie',
      description:
        'مزيج منعش من الفراولة الطبيعية والتوت البري الغني مع الثلج المجروش لنكهة متوازنة بين الحلاوة والانتعاش.',
      price: 80,
      originalPrice: 95,
      weight: 'وسط (350 مل)',
      weights: [
        { label: 'وسط (350 مل)', price: 80, originalPrice: 95 },
        { label: 'لارج (500 مل)', price: 100, originalPrice: 120 },
      ],
      beanType: 'فراولة طازجة وتوت بري طبيعي',
      roastLevel: 'مشروب بارد',
      roastingNotes: 'غني بمضادات الأكسدة والفيتامينات الطبيعية ومُعد طازجًا عند الطلب.',
      imageUrl: '/src/assets/images/product_mango_berry_smoothie_1795901394114.jpg',
      gallery: [
        '/src/assets/images/product_mango_berry_smoothie_1795901394114.jpg',
        '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
      ],
      stockQty: 70,
      isBestseller: 0,
      isFeatured: 1,
      sortOrder: 11,
    },
    {
      name: 'سموزي موكا قهوة بارد',
      slug: 'iced-mocha-coffee-smoothie',
      description:
        'توليفة عز العرب الباردة لمحبي القهوة: شوت إسبريسو طازج مخفوق مع الشوكولاتة الداكنة والحليب المثلج بقوام سموزي فاخر.',
      price: 85,
      originalPrice: null as number | null,
      weight: 'وسط (350 مل)',
      weights: [
        { label: 'وسط (350 مل)', price: 85, originalPrice: null },
        { label: 'لارج (500 مل)', price: 105, originalPrice: null },
      ],
      beanType: 'إسبريسو عز العرب + كاكاو فاخر وحليب مثلج',
      roastLevel: 'مشروب بارد',
      roastingNotes: 'يمزج بين قوة الإسبريسو المحمص طازجًا وانتعاش المشروبات المثلجة.',
      imageUrl: '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
      gallery: [
        '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
        '/src/assets/images/product_espresso_blend_1795874741584.jpg',
      ],
      stockQty: 65,
      isBestseller: 1,
      isFeatured: 1,
      sortOrder: 12,
    },
    {
      name: 'سموزي باشن فروت ومانجو',
      slug: 'passion-mango-smoothie',
      description:
        'كوكتيل استوائي فاخر يجمع بين نكهة الباشن فروت المنعشة وحلاوة المانجو الطبيعية في كوب سموزي مثلج متكامل.',
      price: 85,
      originalPrice: 105,
      weight: 'وسط (350 مل)',
      weights: [
        { label: 'وسط (350 مل)', price: 85, originalPrice: 105 },
        { label: 'لارج (500 مل)', price: 110, originalPrice: 130 },
      ],
      beanType: 'باشن فروت استوائي ومانجو طبيعية',
      roastLevel: 'مشروب بارد',
      roastingNotes: 'مذاق استوائي منعش يناسب الأجواء الدافئة ومحبي النكهات الفاكهية الواضحة.',
      imageUrl: '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
      gallery: [
        '/src/assets/images/category_smoothie_drinks_1795901394846.jpg',
        '/src/assets/images/product_mango_berry_smoothie_1795901394114.jpg',
      ],
      stockQty: 60,
      isBestseller: 0,
      isFeatured: 0,
      sortOrder: 13,
    },
  ];

  const checkSlug = db.prepare('SELECT id FROM products WHERE slug = ?');
  const insertProd = db.prepare(`
    INSERT INTO products (
      category_id, name, slug, description, price, original_price, discount_percent,
      weight, weights_json, bean_type, roast_level, roasting_notes,
      image_url, gallery_json, stock_qty, is_available, is_bestseller, is_featured, is_active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?)
  `);

  for (const p of smoothieProducts) {
    const existing = checkSlug.get(p.slug) as { id: number } | undefined;
    if (existing) continue;
    const discountPercent =
      p.originalPrice && p.originalPrice > p.price
        ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
        : 0;
    insertProd.run(
      catRow.id,
      p.name,
      p.slug,
      p.description,
      p.price,
      p.originalPrice,
      discountPercent,
      p.weight,
      JSON.stringify(p.weights),
      p.beanType,
      p.roastLevel,
      p.roastingNotes,
      p.imageUrl,
      JSON.stringify(p.gallery),
      p.stockQty,
      p.isBestseller,
      p.isFeatured,
      p.sortOrder
    );
  }
}

ensureSmoothieSection();

function ensureNutsSection() {
  let catRow = db.prepare("SELECT id FROM categories WHERE slug = 'luxury-nuts'").get() as
    | { id: number }
    | undefined;

  if (!catRow) {
    const res = db
      .prepare(
        'INSERT INTO categories (name, slug, description, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(
        'المكسرات الفاخرة',
        'luxury-nuts',
        'تشكيلة مختارة من المكسرات المحمصة يوميًا بعناية: كاجو، فستق، لوز، وبندق مقرمش',
        '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
        11
      );
    catRow = { id: Number(res.lastInsertRowid) };
  }

  const nutsProducts = [
    {
      name: 'مكسرات عز العرب المشكلة الفاخرة',
      slug: 'ezz-mixed-luxury-nuts',
      description:
        'خلطة ضيافة فاخرة تجمع بين الكاجو الجامبو والفستق الحلبي واللوز الأمريكي والبندق التركي المحمص طازجًا يوميًا برشة ملح بحري خفيفة.',
      price: 195,
      originalPrice: 230 as number | null,
      weight: '250 جرام',
      weights: [
        { label: '250 جرام', price: 195, originalPrice: 230 },
        { label: '500 جرام', price: 375, originalPrice: 440 },
        { label: '1 كيلو', price: 720, originalPrice: 850 },
      ],
      beanType: 'كاجو جامبو + فستق + لوز أمريكي + بندق',
      roastLevel: 'تحميص مكسرات',
      roastingNotes: 'تحميص هوائي متوازن يحافظ على القرمشة والزيوت الطبيعية للمكسرات.',
      imageUrl: '/src/assets/images/product_roasted_mixed_nuts_1795909246324.jpg',
      gallery: [
        '/src/assets/images/product_roasted_mixed_nuts_1795909246324.jpg',
        '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
      ],
      stockQty: 90,
      isBestseller: 1,
      isFeatured: 1,
      sortOrder: 14,
    },
    {
      name: 'كاجو جامبو محمص ومملح',
      slug: 'roasted-salted-jumbo-cashew',
      description:
        'حبات كاجو جامبو فرز أول محمصة في محمصة عز العرب على حرارة هادئة تمنحها لونًا ذهبيًا ومذاقًا كريميًا مقرمشًا.',
      price: 220,
      originalPrice: null as number | null,
      weight: '250 جرام',
      weights: [
        { label: '250 جرام', price: 220, originalPrice: null },
        { label: '500 جرام', price: 425, originalPrice: null },
        { label: '1 كيلو', price: 810, originalPrice: null },
      ],
      beanType: 'كاجو جامبو W180 طبيعي',
      roastLevel: 'تحميص مكسرات',
      roastingNotes: 'محمص يوميًا بدون زيوت مهدرجة ومعبأ في عبوات محكمة الإغلاق.',
      imageUrl: '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
      gallery: [
        '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
        '/src/assets/images/product_roasted_mixed_nuts_1795909246324.jpg',
      ],
      stockQty: 75,
      isBestseller: 1,
      isFeatured: 1,
      sortOrder: 15,
    },
    {
      name: 'فستق حلبي محمص فاخر',
      slug: 'roasted-premium-pistachio',
      description:
        'فستق فاخر مفتوح طبيعيًا بنكهة الليمون والملح الخفيف، مثالي للتقديم بجانب القهوة العربية والتركي.',
      price: 245,
      originalPrice: 280 as number | null,
      weight: '250 جرام',
      weights: [
        { label: '250 جرام', price: 245, originalPrice: 280 },
        { label: '500 جرام', price: 475, originalPrice: 540 },
        { label: '1 كيلو', price: 920, originalPrice: 1040 },
      ],
      beanType: 'فستق حلبي درجة أولى',
      roastLevel: 'تحميص مكسرات',
      roastingNotes: 'قرمشة مثالية ونكهة طبيعية غنية محفوظة بتغليف يمنع الرطوبة.',
      imageUrl: '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
      gallery: [
        '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
        '/src/assets/images/product_roasted_mixed_nuts_1795909246324.jpg',
      ],
      stockQty: 60,
      isBestseller: 0,
      isFeatured: 1,
      sortOrder: 16,
    },
    {
      name: 'بندق ولوز محمص للضيافة',
      slug: 'roasted-hazelnut-almond-mix',
      description:
        'ثنائي كلاسيكي فاخر من البندق التركي المقشر واللوز المقرمش المحمص بعناية، مناسب للضيافة والحلويات والقهوة.',
      price: 185,
      originalPrice: null as number | null,
      weight: '250 جرام',
      weights: [
        { label: '250 جرام', price: 185, originalPrice: null },
        { label: '500 جرام', price: 355, originalPrice: null },
        { label: '1 كيلو', price: 690, originalPrice: null },
      ],
      beanType: 'بندق تركي مقشر + لوز أمريكي',
      roastLevel: 'تحميص مكسرات',
      roastingNotes: 'تحميص خفيف يبرز حلاوة البندق واللوز الطبيعية بدون مرارة.',
      imageUrl: '/src/assets/images/product_roasted_mixed_nuts_1795909246324.jpg',
      gallery: [
        '/src/assets/images/product_roasted_mixed_nuts_1795909246324.jpg',
        '/src/assets/images/category_luxury_nuts_1795909246203.jpg',
      ],
      stockQty: 85,
      isBestseller: 0,
      isFeatured: 0,
      sortOrder: 17,
    },
  ];

  const checkSlug = db.prepare('SELECT id FROM products WHERE slug = ?');
  const insertProd = db.prepare(`
    INSERT INTO products (
      category_id, name, slug, description, price, original_price, discount_percent,
      weight, weights_json, bean_type, roast_level, roasting_notes,
      image_url, gallery_json, stock_qty, is_available, is_bestseller, is_featured, is_active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 1, ?)
  `);

  for (const p of nutsProducts) {
    const existing = checkSlug.get(p.slug) as { id: number } | undefined;
    if (existing) continue;
    const discountPercent =
      p.originalPrice && p.originalPrice > p.price
        ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
        : 0;
    insertProd.run(
      catRow.id,
      p.name,
      p.slug,
      p.description,
      p.price,
      p.originalPrice,
      discountPercent,
      p.weight,
      JSON.stringify(p.weights),
      p.beanType,
      p.roastLevel,
      p.roastingNotes,
      p.imageUrl,
      JSON.stringify(p.gallery),
      p.stockQty,
      p.isBestseller,
      p.isFeatured,
      p.sortOrder
    );
  }
}

ensureNutsSection();

function migrateHeroTitleIfDefault() {
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return;
  const parsed = safeParseJson<Partial<SiteContent>>(row.value_json, {});
  if (parsed.heroTitle === 'سر القهوة الأصيلة يبدأ من هنا') {
    parsed.heroTitle = DEFAULT_SITE_CONTENT.heroTitle;
    db.prepare("UPDATE site_content SET value_json = ? WHERE key = 'main'").run(JSON.stringify(parsed));
  }
}

migrateHeroTitleIfDefault();

function migrateBrandLogo() {
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return;
  const parsed = safeParseJson<Partial<SiteContent>>(row.value_json, {});
  if (
    !parsed.logoUrl ||
    parsed.logoUrl === '/assets/aistudio/WhatsApp_Image_2026-11-29_at_1.48.11_AM_2dc7d434.jpeg'
  ) {
    parsed.logoUrl = DEFAULT_SITE_CONTENT.logoUrl;
    db.prepare("UPDATE site_content SET value_json = ? WHERE key = 'main'").run(JSON.stringify(parsed));
  }
}

migrateBrandLogo();

function migrateHeroImageIfDefault() {
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return;
  const parsed = safeParseJson<Partial<SiteContent>>(row.value_json, {});
  if (
    !parsed.heroImageUrl ||
    parsed.heroImageUrl === '/src/assets/images/hero_ezz_elarab_roastery_1795874739329.jpg'
  ) {
    parsed.heroImageUrl = DEFAULT_SITE_CONTENT.heroImageUrl;
    db.prepare("UPDATE site_content SET value_json = ? WHERE key = 'main'").run(JSON.stringify(parsed));
  }
}

migrateHeroImageIfDefault();

function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    imageUrl: String(row.image_url ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    productCount: row.product_count !== undefined ? Number(row.product_count) : undefined,
    createdAt: String(row.created_at ?? ''),
  };
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  try {
    if (typeof raw !== 'string' || !raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    categoryId: Number(row.category_id),
    categoryName: row.category_name ? String(row.category_name) : undefined,
    categorySlug: row.category_slug ? String(row.category_slug) : undefined,
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    price: Number(row.price),
    originalPrice: row.original_price !== null && row.original_price !== undefined ? Number(row.original_price) : null,
    discountPercent: Number(row.discount_percent ?? 0),
    weight: String(row.weight ?? '250 جرام'),
    weights: safeParseJson<ProductWeightOption[]>(row.weights_json, []),
    beanType: String(row.bean_type ?? ''),
    roastLevel: String(row.roast_level ?? 'وسط'),
    roastingNotes: String(row.roasting_notes ?? ''),
    imageUrl: String(row.image_url ?? ''),
    gallery: safeParseJson<string[]>(row.gallery_json, []),
    stockQty: Number(row.stock_qty ?? 0),
    isAvailable: Boolean(row.is_available),
    isBestseller: Boolean(row.is_bestseller),
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at ?? ''),
  };
}

function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: Number(row.id),
    orderNumber: String(row.order_number),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    governorate: String(row.governorate),
    area: String(row.area),
    addressDetails: String(row.address_details),
    notes: String(row.notes ?? ''),
    items: safeParseJson<OrderItem[]>(row.items_json, []),
    subtotal: Number(row.subtotal),
    shippingCost: Number(row.shipping_cost ?? 0),
    discountAmount: Number(row.discount_amount ?? 0),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    total: Number(row.total),
    status: String(row.status) as OrderStatus,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCouponRow(row: Record<string, unknown>): Coupon {
  return {
    id: Number(row.id),
    code: String(row.code),
    discountType: (String(row.discount_type) === 'fixed' ? 'fixed' : 'percent'),
    discountValue: Number(row.discount_value),
    minOrderAmount: Number(row.min_order_amount ?? 0),
    expiresAt: row.expires_at ? String(row.expires_at) : null,
    isActive: Boolean(row.is_active),
    usageCount: Number(row.usage_count ?? 0),
    createdAt: String(row.created_at ?? ''),
  };
}

function mapBannerRow(row: Record<string, unknown>): PromoBanner {
  return {
    id: Number(row.id),
    title: String(row.title),
    subtitle: String(row.subtitle ?? ''),
    discountBadge: String(row.discount_badge ?? ''),
    imageUrl: String(row.image_url ?? ''),
    linkCategoryId: row.link_category_id ? Number(row.link_category_id) : null,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export function getRoasterySettings(): RoasterySettings {
  const row = db.prepare('SELECT * FROM roastery_settings WHERE id = 1').get() as Record<string, unknown>;
  return {
    brandName: String(row.brand_name),
    brandEn: String(row.brand_en),
    phone: String(row.phone),
    whatsappNumber: String(row.whatsapp_number),
    address: String(row.address),
    workingHours: String(row.working_hours),
    shippingCost: Number(row.shipping_cost),
    freeShippingThreshold: Number(row.free_shipping_threshold),
    minOrderAmount: Number(row.min_order_amount),
    mapEmbedUrl: String(row.map_embed_url ?? ''),
    facebookUrl: String(row.facebook_url ?? ''),
    instagramUrl: String(row.instagram_url ?? ''),
    tiktokUrl: String(row.tiktok_url ?? ''),
    productsPerRow: Number(row.products_per_row ?? 3),
    showOutOfStock: Boolean(row.show_out_of_stock),
  };
}

export function updateRoasterySettings(input: Partial<RoasterySettings>): RoasterySettings {
  const current = getRoasterySettings();
  const next = { ...current, ...input };
  db.prepare(`
    UPDATE roastery_settings SET
      brand_name = ?, brand_en = ?, phone = ?, whatsapp_number = ?,
      address = ?, working_hours = ?, shipping_cost = ?,
      free_shipping_threshold = ?, min_order_amount = ?, map_embed_url = ?,
      facebook_url = ?, instagram_url = ?, tiktok_url = ?,
      products_per_row = ?, show_out_of_stock = ?
    WHERE id = 1
  `).run(
    next.brandName,
    next.brandEn,
    next.phone,
    next.whatsappNumber,
    next.address,
    next.workingHours,
    next.shippingCost,
    next.freeShippingThreshold,
    next.minOrderAmount,
    next.mapEmbedUrl,
    next.facebookUrl,
    next.instagramUrl,
    next.tiktokUrl,
    next.productsPerRow,
    next.showOutOfStock ? 1 : 0
  );
  return getRoasterySettings();
}

export function getSiteContent(): SiteContent {
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'main'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_SITE_CONTENT;
  return { ...DEFAULT_SITE_CONTENT, ...safeParseJson<Partial<SiteContent>>(row.value_json, {}) };
}

export function updateSiteContent(input: Partial<SiteContent>): SiteContent {
  const current = getSiteContent();
  const next = { ...current, ...input };
  db.prepare(
    "INSERT INTO site_content (key, value_json) VALUES ('main', ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json"
  ).run(JSON.stringify(next));
  return getSiteContent();
}

export function listCategories(onlyActive = false): Category[] {
  const sql = onlyActive
    ? `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC, c.id ASC`
    : `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
       FROM categories c ORDER BY c.sort_order ASC, c.id ASC`;
  const rows = db.prepare(sql).all() as Record<string, unknown>[];
  return rows.map(mapCategoryRow);
}

export function listProducts(onlyActive = false): Product[] {
  const sql = onlyActive
    ? `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = 1 AND c.is_active = 1
       ORDER BY p.sort_order ASC, p.id DESC`
    : `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       ORDER BY p.sort_order ASC, p.id DESC`;
  const rows = db.prepare(sql).all() as Record<string, unknown>[];
  return rows.map(mapProductRow);
}

export function getProductBySlug(slug: string): Product | null {
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? mapProductRow(row) : null;
}

export function listBanners(onlyActive = false): PromoBanner[] {
  const sql = onlyActive
    ? 'SELECT * FROM promo_banners WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM promo_banners ORDER BY sort_order ASC, id ASC';
  const rows = db.prepare(sql).all() as Record<string, unknown>[];
  return rows.map(mapBannerRow);
}

export function listCoupons(): Coupon[] {
  const rows = db.prepare('SELECT * FROM coupons ORDER BY id DESC').all() as Record<string, unknown>[];
  return rows.map(mapCouponRow);
}

export function listOrders(filters?: { status?: string; search?: string; dateFrom?: string; dateTo?: string }): Order[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.status && filters.status !== 'all') {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    clauses.push('(customer_name LIKE ? OR customer_phone LIKE ? OR order_number LIKE ?)');
    params.push(q, q, q);
  }
  if (filters?.dateFrom) {
    clauses.push("date(created_at) >= date(?)");
    params.push(filters.dateFrom);
  }
  if (filters?.dateTo) {
    clauses.push("date(created_at) <= date(?)");
    params.push(filters.dateTo);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM orders ${where} ORDER BY id DESC`).all(...params) as Record<
    string,
    unknown
  >[];
  return rows.map(mapOrderRow);
}

export function getDashboardStats(): DashboardStats {
  const summary = db
    .prepare(`
      SELECT
        COUNT(*) AS totalOrders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS totalSales,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS newOrders,
        SUM(CASE WHEN status = 'preparing' THEN 1 ELSE 0 END) AS preparingOrders,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedOrders
      FROM orders
    `)
    .get() as Record<string, unknown>;

  const prodCnt = db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number };
  const catCnt = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get() as { cnt: number };
  const latestRows = db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 6').all() as Record<string, unknown>[];

  const salesByDayRows = db
    .prepare(`
      SELECT date(created_at) AS d, COALESCE(SUM(total), 0) AS total, COUNT(*) AS count
      FROM orders
      WHERE status != 'cancelled'
      GROUP BY date(created_at)
      ORDER BY d DESC
      LIMIT 7
    `)
    .all() as { d: string; total: number; count: number }[];

  const statusRows = db
    .prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status')
    .all() as { status: OrderStatus; count: number }[];

  return {
    totalOrders: Number(summary.totalOrders ?? 0),
    totalSales: Number(summary.totalSales ?? 0),
    newOrders: Number(summary.newOrders ?? 0),
    preparingOrders: Number(summary.preparingOrders ?? 0),
    completedOrders: Number(summary.completedOrders ?? 0),
    productCount: Number(prodCnt.cnt ?? 0),
    categoryCount: Number(catCnt.cnt ?? 0),
    latestOrders: latestRows.map(mapOrderRow),
    salesByDay: salesByDayRows.reverse().map((r) => ({ date: r.d, total: Number(r.total), count: Number(r.count) })),
    statusBreakdown: statusRows,
  };
}

export function listAdminUsers(): AdminUser[] {
  const rows = db
    .prepare('SELECT id, username, email, full_name, role, active, created_at FROM admin_users ORDER BY id ASC')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    username: String(r.username),
    email: String(r.email),
    fullName: String(r.full_name),
    role: String(r.role) as AdminRole,
    active: Boolean(r.active),
    createdAt: String(r.created_at),
  }));
}

export function mapCustomerRow(row: Record<string, unknown>): CustomerUser {
  return {
    id: Number(row.id),
    fullName: String(row.full_name),
    phone: String(row.phone),
    email: row.email ? String(row.email) : null,
    governorate: String(row.governorate ?? 'الجيزة'),
    area: String(row.area ?? ''),
    addressDetails: String(row.address_details ?? ''),
    createdAt: String(row.created_at ?? ''),
  };
}

export function getCustomerById(id: number): CustomerUser | null {
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? mapCustomerRow(row) : null;
}

export function listCustomerOrders(customerId: number, phone: string): Order[] {
  const rows = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? OR customer_phone = ? ORDER BY id DESC')
    .all(customerId, phone) as Record<string, unknown>[];
  return rows.map(mapOrderRow);
}
