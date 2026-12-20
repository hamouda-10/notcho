export type ProductCategory = 'all' | 'pasta' | 'sauces' | 'bundles';

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'all'>;
  priceEgp: number;
  originalPriceEgp?: number;
  weight: string;
  servings: string;
  prepTime: string;
  spiceLevel: 'هادئ' | 'متوسط' | 'حار' | '—';
  description: string;
  ingredients: string;
  image: string;
  video?: string;
  clipShiftLeft?: string; // e.g. '-18.3%'
  isSignatureBox?: boolean;
  tag?: string;
}

export const PRODUCTS: Product[] = [
  // Three signature animated boxes (using exact hosted clips & stills)
  {
    id: 'spaghetti',
    name: 'سباغيتي نوتشو',
    subtitle: 'الأكثر طلباً · عبوة كلاسيكية',
    category: 'pasta',
    priceEgp: 185,
    weight: '٤٠٠ جم',
    servings: '٢–٣ حصص',
    prepTime: '٩ دقائق',
    spiceLevel: 'هادئ',
    description: 'المكرونة المثالية للّف بالشوكة. تلتقط طبقة رقيقة ومتوازنة من صوص الزبدة السوداني الكريمي في كل لفة.',
    ingredients: 'سميد قمح صلب مشكّل بالبرونز، فول سوداني محمّص، ثوم مطحون، فلفل كالابريا خفيف، ملح بحري، زيت نباتي طبيعي.',
    image:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261219_094431_393f1149-78e8-49ab-b711-9df801ba0f3d.png',
    video:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/b7964d5c-8321-4f4d-b439-3f36d1a3a441.mp4',
    clipShiftLeft: '-18.3%',
    isSignatureBox: true,
    tag: 'أشهر شكل',
  },
  {
    id: 'rigatoni',
    name: 'ريجاتوني نوتشو',
    subtitle: 'مضّلعة من الخارج · مفرّغة من الداخل',
    category: 'pasta',
    priceEgp: 195,
    weight: '٤٠٠ جم',
    servings: '٢–٣ حصص',
    prepTime: '١٠ دقائق',
    spiceLevel: 'متوسط',
    description: 'حزوز خارجية وتجويف داخلي واسع يحمل أكبر قدر ممكن من صوص الزبدة السوداني الكثيف مع كل لقمة.',
    ingredients: 'سميد قمح صلب مشكّل بالبرونز، صوص فول سوداني محمّص غني، رشة فلفل أحمر مدخّن، ثوم محمّص، ملح بحري.',
    image:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261219_094425_9e80cfc8-33b5-40a8-aad9-c713428ea7d4.png',
    video:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/8473a97f-f435-44a4-b391-1ea3ca80027b.mp4',
    clipShiftLeft: '-13.4%',
    isSignatureBox: true,
    tag: 'غنية بالصوص',
  },
  {
    id: 'fusilli',
    name: 'فوزيلي نوتشو',
    subtitle: 'حلزونية تمسك بالقرمشة',
    category: 'pasta',
    priceEgp: 190,
    weight: '٤٠٠ جم',
    servings: '٢–٣ حصص',
    prepTime: '٩ دقائق',
    spiceLevel: 'هادئ',
    description: 'لفّات حلزونية متقنة تمسك بقطع الفول السوداني المجروش والصوص الذهبي في كل دورة، مثالية للتقديم الساخن أو الدافئ.',
    ingredients: 'سميد قمح صلب، معجون فول سوداني محمّص، قطع فول سوداني مجروش، ثوم وملح بحري.',
    image:
      'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261219_094427_bf077ca7-221f-4dd8-9833-9e1deb4f7ac0.png',
    video:
      'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/80d3d778-181d-47ea-ae73-447321c03700.mp4',
    clipShiftLeft: '-11.9%',
    isSignatureBox: true,
    tag: 'الأكثر قرمشة',
  },
  // Extended catalog using generated studio imagery
  {
    id: 'penne',
    name: 'بيني بالزبدة السوداني',
    subtitle: 'مكرونة قلم مشطوفة · عبوة مطبخ',
    category: 'pasta',
    priceEgp: 185,
    weight: '٤٠٠ جم',
    servings: '٢–٣ حصص',
    prepTime: '١٠ دقائق',
    spiceLevel: 'هادئ',
    description: 'حبوب بيني كلاسيكية بقوام متماسك تحتضن الصوص داخل الأنبوب وخارجه، مثالية للغداء السريع أو الطاجن الخفيف.',
    ingredients: 'سميد قمح صلب ١٠٠٪، صوص زبدة فول سوداني محمّص، ملح بحري، ثوم مجفف.',
    image: '/src/assets/images/product_penne_box_1797782637501.jpg',
  },
  {
    id: 'tagliatelle',
    name: 'تالياتيلي أعشاش كريمي',
    subtitle: 'شرائط عريضة فاخرة',
    category: 'pasta',
    priceEgp: 215,
    weight: '٤٥٠ جم',
    servings: '٣ حصص',
    prepTime: '٨ دقائق',
    spiceLevel: 'هادئ',
    description: 'أعشاش مكرونة عريضة تلمع بصوص الزبدة السوداني المخملي فور إضافة مغرفة من ماء السلق الساخن.',
    ingredients: 'سميد قمح صلب مختار، معجون فول سوداني ناعم محمّص ببطء، قليل من زيت الفول السوداني والملح البحري.',
    image: '/src/assets/images/product_tagliatelle_box_1797782639458.jpg',
    tag: 'إصدار خاص',
  },
  {
    id: 'peanut-sauce-jar',
    name: 'برطمان صوص الزبدة السوداني الأصلي',
    subtitle: 'جاهز للسكب · يكفي ٦ وجبات',
    category: 'sauces',
    priceEgp: 240,
    weight: '٣٤٠ جم',
    servings: '٦ حصص',
    prepTime: 'دقيقة واحدة',
    spiceLevel: 'هادئ',
    description: 'الصوص الأيقوني نفسه في برطمان زجاجي محكم. يُخلط مباشرة مع المكرونة الساخنة وقليل من ماء السلق ليعطيك القوام اللامع في ثوانٍ.',
    ingredients: 'فول سوداني مصري محمّص، ثوم محمّص، ملح بحري، رشة ليمون، فلفل أبيض.',
    image: '/src/assets/images/product_peanut_jar_1797782638578.jpg',
    tag: 'الأعلى مبيعاً',
  },
  {
    id: 'chilli-sauce-jar',
    name: 'برطمان صوص سوداني بالفلفل الحار',
    subtitle: 'فلفل كالابريا ورقائق شطة حمراء',
    category: 'sauces',
    priceEgp: 265,
    weight: '٣٤٠ جم',
    servings: '٦ حصص',
    prepTime: 'دقيقة واحدة',
    spiceLevel: 'حار',
    description: 'نفس النعومة الغنية للفول السوداني المحمّص، ممزوجة بزيت الفلفل الحار ورقائق كالابريا لإحساس دافئ ومتوازن لا يُنسى.',
    ingredients: 'فول سوداني محمّص، زيت فلفل كالابريا حار، رقائق شطة حمراء، ثوم، ملح بحري.',
    image: '/src/assets/images/product_chilli_jar_1797782640790.jpg',
    tag: 'لعشاق الحار',
  },
  {
    id: 'crushed-peanuts-tin',
    name: 'علبة فول سوداني مجروش بالملح البحري',
    subtitle: 'توبينج مقرمش فوق الطبق',
    category: 'sauces',
    priceEgp: 120,
    weight: '١٨٠ جم',
    servings: '٨–١٠ رشّات',
    prepTime: 'جاهز فوراً',
    spiceLevel: '—',
    description: 'فول سوداني ذهبي محمّص ومجروش بخشونة مثالية مع بلورات ملح بحري مقرمشة. سر الطبقة الأخيرة في الدقيقة التاسعة.',
    ingredients: 'فول سوداني محمّص ١٠٠٪، ملح بحري خشن.',
    image: '/src/assets/images/product_crushed_peanuts_1797782640988.jpg',
  },
  {
    id: 'family-bundle',
    name: 'بوكس العائلة — نوتشو الكامل',
    subtitle: '٣ عبوات مكرونة + برطمان صوص أصلي',
    category: 'bundles',
    priceEgp: 720,
    originalPriceEgp: 810,
    weight: '١٫٥٤ كجم',
    servings: '٨–١٠ وجبات',
    prepTime: '٩ دقائق',
    spiceLevel: 'متوسط',
    description: 'هدية فاخرة أو تموين أسبوع كامل: سباغيتي، بيني، ولينجويني داخل صندوق أحمر أنيق مع برطمان صوص الزبدة السوداني الأصلي وتوفير ٩٠ ج.م.',
    ingredients: '٣ عبوات مكرونة قمح صلب مشكّلة بالبرونز + برطمان صوص فول سوداني أصلي ٣٤٠ جم.',
    image: '/src/assets/images/product_family_bundle_1797782645821.jpg',
    tag: 'وفّر ٩٠ ج.م',
  },
];

export const CATEGORY_LABELS: Array<{ key: ProductCategory; label: string }> = [
  { key: 'all', label: 'كل المنتجات' },
  { key: 'pasta', label: 'عبوات المكرونة' },
  { key: 'sauces', label: 'الصوصات والإضافات' },
  { key: 'bundles', label: 'بوكسات التوفير' },
];

export const EGYPT_GOVERNORATES: Array<{ name: string; shippingEgp: number; eta: string }> = [
  { name: 'القاهرة', shippingEgp: 45, eta: 'خلال ٢٤–٤٨ ساعة' },
  { name: 'الجيزة', shippingEgp: 45, eta: 'خلال ٢٤–٤٨ ساعة' },
  { name: 'الإسكندرية', shippingEgp: 55, eta: 'خلال ٢–٣ أيام' },
  { name: 'القليوبية', shippingEgp: 50, eta: 'خلال ٢ أيام' },
  { name: 'الشرقية', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'الدقهلية', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'الغربية', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'المنوفية', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'بورسعيد', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'الإسماعيلية', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'السويس', shippingEgp: 60, eta: 'خلال ٢–٣ أيام' },
  { name: 'أسيوط', shippingEgp: 75, eta: 'خلال ٣–٤ أيام' },
  { name: 'المنيا', shippingEgp: 75, eta: 'خلال ٣–٤ أيام' },
  { name: 'سوهاج', shippingEgp: 75, eta: 'خلال ٣–٤ أيام' },
  { name: 'الأقصر وأسوان', shippingEgp: 80, eta: 'خلال ٤–٥ أيام' },
  { name: 'البحر الأحمر', shippingEgp: 80, eta: 'خلال ٣–٥ أيام' },
];

export const FREE_SHIPPING_THRESHOLD = 600;

export type PaymentMethodId = 'cod' | 'wallet' | 'instapay' | 'card' | 'fawry';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  feeNote?: string;
}

export const PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'cod',
    title: 'الدفع عند الاستلام (كاش)',
    subtitle: 'ادفع نقداً أو بالماكينة للمندوب عند استلام طلبك',
  },
  {
    id: 'instapay',
    title: 'إنستا باي (InstaPay)',
    subtitle: 'تحويل فوري بدون رسوم عبر عنوان الدفع اللحظي',
    feeNote: 'الأسرع',
  },
  {
    id: 'wallet',
    title: 'فودافون كاش / محافظ إلكترونية',
    subtitle: 'فودافون كاش، أورانج كاش، اتصالات كاش، WE Pay',
  },
  {
    id: 'card',
    title: 'بطاقة بنكية أو ميزة',
    subtitle: 'Visa · Mastercard · Meeza بعملة الجنيه المصري',
  },
  {
    id: 'fawry',
    title: 'فوري باي (Fawry)',
    subtitle: 'احصل على كود دفع صالح ٢٤ ساعة في أي فرع فوري',
  },
];

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export const PROMO_CODES: Record<
  string,
  { type: 'percent' | 'fixed' | 'freeship'; value: number; label: string }
> = {
  NOCCIO10: { type: 'percent', value: 10, label: 'خصم ١٠٪ على إجمالي المنتجات' },
  WELCOME: { type: 'fixed', value: 50, label: 'خصم ٥٠ ج.م للطلب الأول' },
  FREESHIP: { type: 'freeship', value: 0, label: 'توصيل مجاني لجميع المحافظات' },
};
