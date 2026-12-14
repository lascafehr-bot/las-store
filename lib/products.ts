import type { BrewStyle } from "./recipes";
import type { CategoryId } from "./config";

export type ProductColor = {
  id: string;
  label: string;
  labelEn: string;
  swatch: string;
  images: string[];
};

export type LocalizedText = {
  ar: string;
  en: string;
};

export type CoffeeProfile = {
  origin?: LocalizedText;
  altitude?: LocalizedText;
  process?: LocalizedText;
  processDescription?: LocalizedText;
  roastNotes?: LocalizedText;
  flavors?: LocalizedText;
  variety?: LocalizedText;
  brew?: LocalizedText;
  weight?: LocalizedText;
};

export type BeanWeight = {
  id: string;
  label: string;
  labelEn: string;
  price?: number;
  /** Photos shown when this weight is chosen; without them the product's own photos stay. */
  images?: string[];
};

export type ProductSize = {
  id: string;
  label: string;
  labelEn: string;
  /** Only when this size costs something other than the product's price. */
  price?: number;
  images: string[];
};

/** How to prepare a product that is not coffee (tea, ...), shown as its own card on the product page. */
export type Preparation = {
  title: LocalizedText;
  steps: LocalizedText[];
  tip?: LocalizedText;
  note?: LocalizedText;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  price: number;
  category: CategoryId;
  image: string;
  images?: string[];
  colors?: ProductColor[];
  /** Sizes of a product that is not coffee (coffee uses `weights`); the customer has to choose one. */
  sizes?: ProductSize[];
  specs?: string[];
  coffeeProfile?: CoffeeProfile;
  weights?: BeanWeight[];
  featured?: boolean;
  badge?: string;
  /** The price before the discount; shown struck through next to the real price. */
  oldPrice?: number;
  /** English version of `specs`. */
  specsEn?: string[];
  preparation?: Preparation;
  /** A box whose coffees the customer picks: one 250 g coffee and one 125 g coffee, from these products (by slug). */
  bundle?: { quarter: string[]; eighth: string[] };
  /** Shows the espresso recipe (a coffee, or a box that holds espresso coffees). */
  espresso?: boolean;
  /** Recipes shown on a ready-made box page (the coffees inside it). */
  brewStyles?: BrewStyle[];
  /** The only cities this product is delivered to (Arabic names from lib/cities.ts); the checkout warns and refuses other cities. */
  deliveryCities?: string[];
  /** Delivered by LAS itself, never handed to Aramex (e.g. frozen goods). */
  ownDelivery?: boolean;
  /** Which brewing recipe the page shows: "premium" (125 g coffees, 88 degrees) or "classic" (250 g coffees, 91 degrees). */
  brewStyle?: "premium" | "classic";
  /** Not listed and not for sale (its page can still be opened by its address, to review it before opening it). */
  hidden?: boolean;
};

export const BEAN_WEIGHTS: BeanWeight[] = [
  { id: "100g", label: "100غم", labelEn: "100g" },
  { id: "250g", label: "250غم", labelEn: "250g" },
  { id: "1kg", label: "1كغم", labelEn: "1kg" },
];

export const PRODUCTS: Product[] = [
  {
    id: "1",
    slug: "las-mug",
    name: "مق لاس",
    nameEn: "LAS Mug",
    description:
      "صُمم مق لاس ليكون رفيقك اليومي أينما كنت، سواء في المنزل، أو المكتب، أو أثناء التنقل. يجمع بين التصميم الأنيق والأداء العملي، مع هيكل سهل الحمل يحافظ على مشروبك بدرجة الحرارة المثالية لفترة أطول.",
    descriptionEn:
      "Designed to be your daily companion at home, the office, or on the go — elegant design meets practical performance.",
    price: 29,
    category: "merch",
    image: "/products/las-mug/g-2-front.webp",
    images: [
      "/products/las-mug/g-2-front.webp",
      "/products/las-mug/g-1-side.webp",
      "/products/las-mug/g-3-car.webp",
      "/products/las-mug/g-4-gym.webp",
      "/products/las-mug/b-2-front.webp",
      "/products/las-mug/b-1-side.webp",
      "/products/las-mug/b-3-table.webp",
      "/products/las-mug/b-4-hand.webp",
    ],
    colors: [
      {
        id: "grey",
        label: "رمادي",
        labelEn: "Grey",
        swatch: "#4a4a4a",
        images: [
          "/products/las-mug/g-2-front.webp",
          "/products/las-mug/g-1-side.webp",
          "/products/las-mug/g-3-car.webp",
          "/products/las-mug/g-4-gym.webp",
        ],
      },
      {
        id: "pink",
        label: "بيج",
        labelEn: "Beige",
        swatch: "#c4b5a5",
        images: [
          "/products/las-mug/b-2-front.webp",
          "/products/las-mug/b-1-side.webp",
          "/products/las-mug/b-3-table.webp",
          "/products/las-mug/b-4-hand.webp",
        ],
      },
    ],
    specs: [
      "تصميم أنيق وعصري.",
      "محكم الإغلاق مع زر أمان لمنع التسرب.",
      "يحافظ على حرارة المشروبات لأكثر من 3 ساعات.",
      "يحافظ على برودة المشروبات لأكثر من 6 ساعات.",
      "متوفر بلونين: الرمادي والبيج، بتدرجات تناسب الجميع.",
      "مقبض (حلقة) علوي سهل الحمل.",
    ],
    specsEn: [
      "Elegant, modern design.",
      "Leak-proof lid with a safety button.",
      "Keeps drinks hot for more than 3 hours.",
      "Keeps drinks cold for more than 6 hours.",
      "Available in two colors: grey and beige.",
      "A top carry handle (loop) for easy carrying.",
    ],
    featured: true,
    badge: "جديد",
  },
  {
    id: "2",
    slug: "las-granola",
    name: "جرانولا لاس",
    nameEn: "LAS Granola",
    description:
      "جرانولا خاصة تُحضّر وتُحمّص داخل المقهى بعناية، بمزيج من الشوفان والعسل الطبيعي والمكسرات والبذور والفواكه المجففة، لتمنحك قوامًا مقرمشًا ونكهة متوازنة. خيار صحي ومغذٍ، مناسب للرياضيين ولوجبة الإفطار أو كوجبة خفيفة خلال اليوم.",
    descriptionEn:
      "A house granola prepared and roasted in the café, with oats, natural honey, nuts, seeds, and dried fruit. Crisp texture and a balanced flavor. A nourishing option for breakfast or a snack.",
    price: 27,
    category: "merch",
    image: "/products/las-granola/granola-1.webp",
    images: [
      "/products/las-granola/granola-1.webp",
      "/products/las-granola/granola-2.webp",
      "/products/las-granola/granola-3.webp",
    ],
    specs: [
      "التحضير: تُحضّر وتُحمّص داخل المقهى.",
      "المكونات: الشوفان، العسل الطبيعي، المكسرات، الزبيب.",
      "مناسبة للإفطار أو كوجبة خفيفة.",
      "الحفظ: تُحفظ في مكان بارد وجاف داخل عبوة محكمة الإغلاق.",
      "الوزن: 170 جم.",
    ],
    featured: true,
  },
  {
    id: "glass-cup",
    slug: "las-glass-cup",
    name: "كاسة لاس الزجاجية",
    nameEn: "LAS Glass Cup",
    description: "كاسة زجاجية شفافة بشعار لاس، مناسبة للقهوة المثلجة والمشروبات الباردة.",
    descriptionEn: "A clear glass cup with the LAS logo, made for iced coffee and cold drinks.",
    price: 11,
    category: "merch",
    image: "/products/las-glass-cup/1.webp",
    images: ["/products/las-glass-cup/1.webp", "/products/las-glass-cup/2.webp"],
    specs: ["الحجم: 370 مل."],
    specsEn: ["Size: 370 ml."],
  },
  {
    id: "straw",
    slug: "las-straw",
    name: "مصاصة لاس",
    nameEn: "LAS Straw",
    description: "مصاصة ستيل من لاس، للمشروبات الباردة فقط.",
    descriptionEn: "A steel straw from LAS, for iced drinks only.",
    price: 9,
    category: "merch",
    image: "/products/box-extras/straw-2.webp",
  },
  {
    id: "paper-cups",
    slug: "las-paper-cups",
    name: "أكواب لاس الورقية",
    nameEn: "LAS Paper Cups",
    description: "أكواب ورقية بشعار لاس للقهوة والمشروبات الساخنة.",
    descriptionEn: "Paper cups with the LAS logo for coffee and hot drinks.",
    price: 22,
    category: "merch",
    image: "/products/las-paper-cups/small-9oz.webp",
    sizes: [
      { id: "9oz", label: "صغير 9 أونص", labelEn: "Small 9 oz", images: ["/products/las-paper-cups/small-9oz.webp", "/products/las-paper-cups/stack-1.webp", "/products/las-paper-cups/stack-2.webp"] },
      { id: "12oz", label: "كبير 12 أونص", labelEn: "Large 12 oz", images: ["/products/las-paper-cups/large-12oz.webp", "/products/las-paper-cups/stack-1.webp", "/products/las-paper-cups/stack-2.webp"] },
    ],
    specs: [
      "عدد الأكواب: 20 كوب.",
      "المقاس: 9 أو 12 أونص حسب الخيار.",
      "التصميم: حسب الخيار المختار.",
      "الخامة: ورق دبل وول (Double Wall) لعزل حراري.",
      "التحمل: مناسبة للمشروبات الساخنة وتتحمل درجات الحرارة العالية.",
      "الاستخدام: جميع مشروبات القهوة ومنتجات الحليب.",
    ],
    specsEn: [
      "Number of cups: 20.",
      "Size: 9 or 12 oz, depending on the option.",
      "Design: depends on the option chosen.",
      "Material: double wall paper for heat insulation.",
      "Heat: suitable for hot drinks and withstands high temperatures.",
      "Use: all coffee drinks and milk products.",
    ],
  },
  {
    id: "tea",
    slug: "las-tea",
    name: "شاي لاس",
    nameEn: "LAS Tea",
    description:
      "مزيج حصري من: ثلاثة أنواع مختارة من أجود أوراق الشاي، تمتزج بتناغم مع توليفة خاصة من التوابل العطرية، لتمنحك نكهة غنية وشخصية عطرية فريدة في كل كوب.",
    descriptionEn:
      "An exclusive blend of three selected types of the finest tea leaves, harmonised with a special mix of aromatic spices, for a rich flavour and a unique fragrant character in every cup.",
    price: 44,
    category: "merch",
    image: "/products/las-tea/1.webp",
    images: ["/products/las-tea/1.webp", "/products/las-tea/2.webp"],
    specs: ["12 كيس شاي مختص."],
    specsEn: ["12 specialty tea bags."],
    preparation: {
      title: { ar: "طريقة تحضير شاي لاس", en: "How to make LAS Tea" },
      steps: [
        { ar: "سخّن 250 مل من الماء حتى الغليان.", en: "Bring 250 ml of water to the boil." },
        { ar: "ضع كيس شاي لاس في الكوب.", en: "Put one LAS tea bag in the cup." },
        { ar: "اسكب الماء الساخن فوق الكيس.", en: "Pour the hot water over the bag." },
        { ar: "اتركه من 3 إلى 5 دقائق حتى تتجانس النكهات وتظهر رائحتها العطرية.", en: "Leave it for 3 to 5 minutes, until the flavours blend and the aroma comes out." },
      ],
      tip: { ar: "نصيحة لاس: اترك الشاي يتخمّر للمدة المناسبة حسب قوة النكهة التي تفضلها.", en: "LAS tip: let the tea steep as long as suits the strength you like." },
      note: { ar: "كيس واحد = كوب واحد (250 مل).", en: "One bag = one cup (250 ml)." },
    },
  },
  {
    // Frozen: Aramex does not carry it, LAS delivers it itself, in Jeddah and Riyadh only (the checkout enforces it).
    id: "frozen-cookies",
    slug: "las-frozen-cookies",
    name: "كوكيز لاس المجمد",
    nameEn: "LAS Frozen Cookies",
    description:
      "كوكيز لاس صار أقرب لك!\nعجينتنا الخاصة جاهزة للخبز، بمذاق غني وقوام مثالي يجمع بين الطراوة والقرمشة. فقط اخبزها واستمتع بلحظات كوكيز طازجة من فرنك.",
    descriptionEn:
      "LAS cookies are now closer to you!\nOur own dough, ready to bake: a rich taste and a perfect texture, soft and crisp. Just bake it and enjoy fresh cookies from your own oven.",
    price: 60,
    category: "merch",
    image: "/products/las-frozen-cookies/1.webp",
    images: ["/products/las-frozen-cookies/1.webp", "/products/las-frozen-cookies/2.webp", "/products/las-frozen-cookies/3.webp"],
    specs: [
      "التوصيل متاح ومجاني لجدة والرياض فقط.",
      "التحضير والتوصيل خلال 3 أيام.",
      "6 قطع، الوزن الصافي 480 جرام (80 جرام للقطعة).",
      "كوكيز كلاسيك بالشوكولاتة.",
      "مسببات الحساسية: القمح والجلوتين، البيض، الحليب ومشتقاته.",
      "القيم الغذائية لكل حبة (80 جرام): السعرات الحرارية 347، الدهون الكلية 24.3 جم، الدهون المشبعة 14.6 جم، الدهون المتحولة 0.2 جم، الكربوهيدرات الكلية 25.2 جم، السكريات الكلية 9.2 جم، الألياف الغذائية 2.3 جم، البروتين 3.4 جم.",
      "يُحفظ مجمّداً عند -18 درجة مئوية أو أقل.",
    ],
    specsEn: [
      "Free delivery, to Jeddah and Riyadh only.",
      "Prepared and delivered within 3 days.",
      "6 pieces, net weight 480 g (80 g each).",
      "Classic chocolate chip cookies.",
      "Allergens: wheat and gluten, egg, milk and dairy.",
      "Nutrition per cookie (80 g): calories 347, total fat 24.3 g, saturated fat 14.6 g, trans fat 0.2 g, total carbohydrates 25.2 g, total sugars 9.2 g, dietary fibre 2.3 g, protein 3.4 g.",
      "Keep frozen at -18 C or below.",
    ],
    preparation: {
      title: { ar: "طريقة تحضير الكوكيز", en: "How to bake the cookies" },
      steps: [
        { ar: "من الفريزر مباشرةً إلى فرن مُسخّن على 190° بحرارة سفلية، لمدة 8 – 10 دقائق.", en: "Straight from the freezer into an oven preheated to 190°, with bottom heat, for 8 – 10 minutes." },
      ],
    },
    deliveryCities: ["جدة", "الرياض"],
    ownDelivery: true,
  },
  {
    id: "3",
    slug: "hambela-natural",
    name: "أثيوبي - همبيلا - مجفف",
    nameEn: "Ethiopia — Hambela Natural",
    description:
      "من مرتفعات همبيلا في إثيوبيا، تنمو حبوب هذا المحصول في بيئة مثالية وارتفاعات شاهقة، ما يمنحها طابعًا عطريًا مميزًا ونكهات فاكهية زاهية تجمع بين اليوسفي والياسمين والزبيب، بحموضة منعشة وقوام مستدير ونهاية حلوة طويلة.",
    descriptionEn:
      "From the Hambela highlands of Ethiopia, this coffee grows in an ideal setting at high altitude, with an aromatic character and bright fruit notes of mandarin, jasmine, and raisin, refreshing acidity, a round body, and a long sweet finish.",
    price: 68,
    category: "coffee",
    image: "/products/hambela-natural/q-1.webp",
    images: [
      "/products/hambela-natural/q-1.webp",
      "/products/hambela-natural/q-2.webp",
      "/products/hambela-natural/q-3.webp",
    ],
    brewStyle: "classic",
    espresso: true,
    coffeeProfile: {
      origin: { ar: "إثيوبيا — همبيلا", en: "Ethiopia — Hambela" },
      process: { ar: "مجفف", en: "Natural" },
      processDescription: {
        ar: "تُنتقى ثمار القهوة الناضجة بعناية، ثم تُجفف كاملة تحت أشعة الشمس مع تقليبها باستمرار لضمان تجفيف متوازن. تُسهم هذه المعالجة في إبراز حلاوة المحصول ونكهاته الفاكهية والعطرية، بقوام مستدير ونهاية حلوة وممتدة.",
        en: "Ripe cherries are selected with care, then dried whole in the sun and turned continuously for even drying. This process brings out the coffee’s sweetness and fruit and floral notes, with a round body and a long sweet finish.",
      },
      flavors: {
        ar: "يوسفي • ياسمين • زبيب",
        en: "Mandarin • jasmine • raisin",
      },
      brew: { ar: "مناسب للـ V60 والإسبريسو", en: "Suitable for V60 and espresso" },
    },
    weights: [
      { id: "250g", label: "250غم", labelEn: "250g", price: 68 },
      { id: "1kg", label: "1كغم", labelEn: "1kg", price: 202, images: ["/products/hambela-natural/k-1.webp", "/products/hambela-natural/k-2.webp", "/products/hambela-natural/k-3.webp"] },
    ],
    featured: true,
  },
  {
    id: "4",
    slug: "salvador-la-majada",
    name: "سلڤادوري - لاماجادا - مغسول",
    nameEn: "Salvador — La Majada Washed",
    description:
      "من أراضي السلڤادور، يأتي محصول لاماجادا بطابع غني يجمع بين حلاوة الكراميل وإيحاءات البندق المحمص، مع حمضية ناعمة وقوام ممتلئ يمنح الكوب عمقًا وتوازنًا واضحًا.",
    descriptionEn:
      "From El Salvador, La Majada has a rich character of caramel sweetness and roasted hazelnut, with soft acidity and a full body.",
    price: 63,
    category: "coffee",
    image: "/products/salvador-la-majada/q-1.webp",
    images: [
      "/products/salvador-la-majada/q-1.webp",
      "/products/salvador-la-majada/q-2.webp",
      "/products/salvador-la-majada/q-3.webp",
    ],
    espresso: true,
    coffeeProfile: {
      origin: { ar: "السلڤادور – لاماجادا", en: "El Salvador — La Majada" },
      process: { ar: "مغسول", en: "Washed" },
      processDescription: {
        ar: "تخضع حبوب لاماجادا للمعالجة المغسولة، حيث تُزال طبقات الثمرة وتُغسل الحبوب بعناية قبل تجفيفها، مما يبرز نقاء الكوب ووضوح نكهاته، ويحافظ على توازن خصائص المحصول.",
        en: "La Majada is washed: the fruit layers are removed and the beans are washed with care before drying, for a clean cup and a clear, balanced profile.",
      },
      roastNotes: { ar: "متوسط", en: "Medium" },
      flavors: {
        ar: "كراميل • حلاوة • بندق محمص • حمضية ناعمة",
        en: "Caramel • sweetness • roasted hazelnut • soft acidity",
      },
      brew: { ar: "إسبريسو", en: "Espresso" },
      weight: { ar: "250 جم", en: "250g" },
    },
    weights: [
      { id: "250g", label: "250غم", labelEn: "250g", price: 63 },
      { id: "1kg", label: "1كغم", labelEn: "1kg", price: 178, images: ["/products/salvador-la-majada/k-1.webp", "/products/salvador-la-majada/k-2.webp", "/products/salvador-la-majada/k-3.webp"] },
    ],
    featured: true,
  },
  {
    id: "5",
    slug: "monte-natural",
    name: "كولومبي - مونتي - مجفف",
    nameEn: "Colombia — Monte Natural",
    description:
      "من كولومبيا، يأتي محصول مونتي بطابع فاكهي واضح وحلاوة متوازنة، مع إيحاءات الكرز وقوام ممتلئ يمنح الكوب حضورًا غنيًا ومتناسقًا.\n\nتخضع الحبوب للمعالجة المجففة، مما يبرز حلاوتها الطبيعية ويعزز طابعها الفاكهي، لتقدم كوبًا غنيًا وممتدًا بتوازن لطيف بين الحلاوة والفاكهية.",
    descriptionEn:
      "From Colombia, Monte has a clear fruit character and balanced sweetness, with cherry notes and a full body.\n\nThe beans are naturally processed, which brings out their sweetness and fruit, for a rich cup with a gentle balance of sweetness and fruit.",
    price: 70,
    category: "coffee",
    image: "/products/monte-natural/q-1.webp",
    images: [
      "/products/monte-natural/q-1.webp",
      "/products/monte-natural/q-2.webp",
      "/products/monte-natural/q-3.webp",
    ],
    brewStyle: "classic",
    coffeeProfile: {
      origin: { ar: "كولومبيا", en: "Colombia" },
      process: { ar: "مجفف", en: "Natural" },
      processDescription: {
        ar: "معالجة مجففة، تُجفف فيها حبوب القهوة داخل الثمرة للحفاظ على الحلاوة الطبيعية وإبراز الخصائص الفاكهية للمحصول.",
        en: "Natural process: the coffee dries in the fruit to keep its natural sweetness and fruit character.",
      },
      roastNotes: { ar: "متوسط", en: "Medium" },
      flavors: {
        ar: "فاكهية • حلاوة • كرز",
        en: "Fruity • sweetness • cherry",
      },
      brew: { ar: "مناسب للـ V60", en: "Suitable for V60" },
      weight: { ar: "250 جم", en: "250g" },
    },
    weights: [
      { id: "250g", label: "250غم", labelEn: "250g", price: 70 },
      { id: "1kg", label: "1كغم", labelEn: "1kg", price: 208, images: ["/products/monte-natural/k-1.webp", "/products/monte-natural/k-2.webp", "/products/monte-natural/k-3.webp"] },
    ],
    featured: true,
  },
  {
    id: "6",
    slug: "yemeni-premium",
    name: "يمني - مجفف لاهوائي",
    nameEn: "Yemen — Natural Anaerobic",
    description:
      "من أعالي جبال اليمن، يأتي محصول يعكس تفرّد بيئته وطبيعة أرضه، بطابع غني ومتوازن يجمع بين حلاوة ناعمة وإيحاءات الفانيلا والفواكه الاستوائية، مع لمسات اللوز والزبيب ونهاية حلوة ممتدة.",
    descriptionEn:
      "From the high mountains of Yemen, a coffee that reflects its place: rich and balanced, with soft sweetness, vanilla and tropical fruit, almond and raisin, and a long sweet finish.",
    price: 67,
    category: "coffee",
    image: "/products/yemeni-premium/e-1.webp",
    images: [
      "/products/yemeni-premium/e-1.webp",
      "/products/yemeni-premium/e-2.webp",
    ],
    brewStyle: "premium",
    coffeeProfile: {
      origin: { ar: "اليمن", en: "Yemen" },
      process: { ar: "مجفف لاهوائي (Natural Anaerobic)", en: "Natural Anaerobic" },
      processDescription: {
        ar: "تُنتقى الثمار الناضجة بعناية، ثم تخضع لتخمير لاهوائي داخل بيئة محكمة قبل تجفيفها طبيعيًا، مما يعزز الحلاوة والطابع الفاكهي مع الحفاظ على قوام غني وتوازن واضح.",
        en: "Ripe cherries are selected with care, then fermented in a sealed anaerobic environment before natural drying, which builds sweetness and fruit while keeping a rich body and clear balance.",
      },
      roastNotes: { ar: "متوسطة", en: "Medium" },
      flavors: {
        ar: "فانيلا • فواكه استوائية • لوز • زبيب",
        en: "Vanilla • tropical fruit • almond • raisin",
      },
      brew: { ar: "مناسب للـ V60", en: "Suitable for V60" },
      weight: { ar: "125 جم", en: "125g" },
    },
    weights: [
      { id: "125g", label: "125غم", labelEn: "125g", price: 67 },
    ],
    featured: true,
  },
  {
    id: "7",
    slug: "colombia-strawberry",
    name: "كولومبي - كاستيلينا - إنفيوجن",
    nameEn: "Colombia — Castellina Infusion",
    description:
      "من قلب كولومبيا، يأتي هذا المحصول من سلالة Pink Bourbon بطابع فاكهي واضح، تبرز فيه حلاوة الفراولة ونضارة الخوخ، مع لمسات من الشعير وقوام ممتلئ ونهاية حلوة وممتدة.",
    descriptionEn:
      "From Colombia, this Pink Bourbon lot has a clear fruit character, with strawberry sweetness and peach freshness, barley notes, a full body, and a long sweet finish.",
    price: 70,
    category: "coffee",
    image: "/products/colombia-strawberry/e-1.webp",
    images: [
      "/products/colombia-strawberry/e-1.webp",
      "/products/colombia-strawberry/e-2.webp",
    ],
    brewStyle: "premium",
    coffeeProfile: {
      origin: { ar: "كولومبيا", en: "Colombia" },
      variety: { ar: "Pink Bourbon", en: "Pink Bourbon" },
      process: { ar: "Infusion", en: "Infusion" },
      processDescription: {
        ar: "تُعالج الحبوب بطريقة التشريب (Infusion)، حيث تُدمج نكهات الفراولة خلال إحدى مراحل المعالجة لتعزيز الطابع الفاكهي وإبراز حضوره في الكوب.",
        en: "Processed by infusion, with strawberry notes introduced during processing to lift the fruit character in the cup.",
      },
      roastNotes: {
        ar: "محمص بعناية لإبراز خصائص المحصول ونكهاته",
        en: "Roasted with care to show the lot’s character and flavors",
      },
      flavors: {
        ar: "فراولة • خوخ • شعير",
        en: "Strawberry • peach • barley",
      },
      brew: { ar: "مناسب للـ V60", en: "Suitable for V60" },
      weight: { ar: "125 جم", en: "125g" },
    },
    weights: [
      { id: "125g", label: "125غم", labelEn: "125g", price: 70 },
    ],
    featured: true,
  },
  {
    id: "8",
    slug: "colombia-melo-yelo",
    name: "كولومبي - ميلو يلو - إنفيوجن",
    nameEn: "Colombia — Melo Yelo Infusion",
    description:
      "من مرتفعات ويلا في كولومبيا، يأتي ميلو يلو بطابع فاكهي واضح وقوام ممتلئ. يُقطف بعناية، ثم يخضع لتخمير هوائي لمدة 12 ساعة، يليه تجفيف طبيعي بطيء لمدة 12–16 يومًا مع تقليب مستمر.\n\nوالنتيجة كوب غني بالحلاوة الطبيعية وإيحاءات الخوخ، بقوام ممتلئ وتوازن وامتداد مميز.",
    descriptionEn:
      "From the Huila highlands of Colombia, Melo Yelo has a clear fruit character and a full body. It is picked with care, then aerobically fermented for 12 hours, then slow-dried naturally for 12–16 days with constant turning.\n\nThe cup is rich in natural sweetness and peach, with a full body, balance, and a distinct finish.",
    price: 61,
    category: "coffee",
    image: "/products/colombia-melo-yelo/e-1.webp",
    images: [
      "/products/colombia-melo-yelo/e-1.webp",
      "/products/colombia-melo-yelo/e-2.webp",
    ],
    brewStyle: "premium",
    coffeeProfile: {
      origin: { ar: "كولومبيا – ويلا", en: "Colombia — Huila" },
      process: { ar: "تخمير هوائي وتجفيف طبيعي", en: "Aerobic fermentation and natural drying" },
      processDescription: {
        ar: "تخمير هوائي لمدة 12 ساعة، يليه تجفيف طبيعي بطيء لمدة 12–16 يومًا مع تقليب مستمر للحفاظ على جودة الحبوب وإبراز خصائصها الطبيعية.",
        en: "Aerobic fermentation for 12 hours, then slow natural drying for 12–16 days with constant turning, to keep bean quality and show its natural character.",
      },
      roastNotes: { ar: "متوسط", en: "Medium" },
      flavors: {
        ar: "فاكهية • خوخ",
        en: "Fruity • peach",
      },
      brew: { ar: "مناسب للـ V60", en: "Suitable for V60" },
      weight: { ar: "125 جم", en: "125g" },
    },
    weights: [
      { id: "125g", label: "125غم", labelEn: "125g", price: 61 },
    ],
    featured: true,
  },
  {
    id: "9",
    slug: "uganda-rwenzori",
    name: "أوغندي - روينزوري - مجفف",
    nameEn: "Uganda — Rwenzori Natural",
    description:
      "من أوغندا، يأتي محصول روينزوري بطابع غني ومتوازن، يجمع بين حلاوة العسل وإيحاءات الفواكه المجففة والكاكاو، مع قوام ممتلئ يمنح الكوب حضورًا واضحًا ونهاية متناسقة.",
    descriptionEn:
      "From Uganda, Rwenzori has a rich, balanced character of honey sweetness, dried fruit, and cacao, with a full body and a clear, even finish.",
    price: 52,
    category: "coffee",
    image: "/products/uganda-rwenzori/q-1.webp",
    images: [
      "/products/uganda-rwenzori/q-1.webp",
      "/products/uganda-rwenzori/q-2.webp",
      "/products/uganda-rwenzori/q-3.webp",
    ],
    brewStyle: "classic",
    espresso: true,
    coffeeProfile: {
      origin: { ar: "أوغندا", en: "Uganda" },
      process: { ar: "مجفف", en: "Natural" },
      processDescription: {
        ar: "تخضع الحبوب للمعالجة المجففة، مما يبرز حلاوتها الطبيعية ويعزز طابع الفواكه المجففة والكاكاو، مع الحفاظ على قوام ممتلئ وغني.",
        en: "The beans are naturally processed, which brings out their sweetness and dried fruit and cacao, while keeping a full, rich body.",
      },
      flavors: {
        ar: "عسل • فواكه مجففة • كاكاو",
        en: "Honey • dried fruit • cacao",
      },
      brew: { ar: "مناسب للـ V60 والإسبريسو", en: "Suitable for V60 and espresso" },
      weight: { ar: "250 جم", en: "250g" },
    },
    weights: [
      { id: "250g", label: "250غم", labelEn: "250g", price: 52 },
      { id: "1kg", label: "1كغم", labelEn: "1kg", price: 151, images: ["/products/uganda-rwenzori/k-1.webp", "/products/uganda-rwenzori/k-2.webp", "/products/uganda-rwenzori/k-3.webp"] },
    ],
    featured: true,
  },
  {
    id: "box-classic",
    slug: "las-classic-box",
    hidden: true, // taken off the store on the owner's request; remove this line to show it again
    name: "LAS Classic Box",
    nameEn: "LAS Classic Box",
    description:
      "تجربة نكهات من حول العالم.\n\nرحلة بين مزارع القهوة وأصولها المختلفة، اخترنا لكم خلالها ثلاثة محاصيل مميزة من مناطق زراعية متنوعة، لتكتشفوا ثراء الإيحاءات واختلاف النكهات في كل فنجان.\n\nالسعر شامل الضريبة والتوصيل.\n\nClassic Origins. Distinctive Flavors.",
    descriptionEn:
      "A tasting trip around the world.\n\nA journey between coffee farms and their different origins. We chose three distinctive crops from different growing regions, so you can discover the richness of the notes and how the flavors change in every cup.\n\nThe price includes VAT and delivery.\n\nClassic Origins. Distinctive Flavors.",
    brewStyles: ["classic"],
    espresso: true,
    price: 159,
    oldPrice: 248,
    category: "bundles",
    image: "/products/las-classic-box/box.webp",
    images: [
      "/products/las-classic-box/box.webp",
      "/products/box-extras/stickers.webp",
      "/products/box-extras/straw-2.webp",
      "/products/box-extras/cookies-brownie.webp",
      "/products/box-extras/glass.webp",
    ],
    specs: [
      "يضم البوكس ثلاثة محاصيل، بوزن 250 جرام لكل محصول:",
      "إثيوبي (Ethiopian) – للقهوة المقطّرة والإسبريسو.",
      "كولومبي مونتي (Colombian Monte) – للقهوة المقطّرة.",
      "أوغندي (Ugandan) – للقهوة المقطّرة والإسبريسو.",
      "كاسة زجاجية.",
      "مصاصة ستيل.",
      "مجموعة استيكرات LAS.",
      "ميني براوني.",
      "ميني كوكيز.",
    ],
    specsEn: [
      "The box holds three coffees, 250 g each:",
      "Ethiopian – for filter coffee and espresso.",
      "Colombian Monte – for filter coffee.",
      "Ugandan – for filter coffee and espresso.",
      "A glass cup.",
      "A steel straw.",
      "A set of LAS stickers.",
      "Mini brownie.",
      "Mini cookies.",
    ],
    featured: true,
  },
  {
    id: "box-premium",
    slug: "las-premium-box",
    hidden: true, // taken off the store on the owner's request; remove this line to show it again
    name: "LAS Premium Box",
    nameEn: "LAS Premium Box",
    description:
      "تجربة قهوة استثنائية.\n\nمن محمصة لاس، اخترنا لكم مجموعة مميزة من أجود أنواع القهوة المختصة، لتعيشوا تجربة متنوعة تجمع بين النكهات الفريدة والمذاق الفاخر.\n\nالسعر شامل الضريبة والتوصيل.\n\nمن محمصتنا إلى فنجانكم… تجربة، تتذوقون بها العالم من خلال القهوة.",
    descriptionEn:
      "An exceptional coffee experience.\n\nFrom LAS roastery, we chose a distinctive selection of the finest specialty coffees, for a varied experience that brings together unique flavors and a luxurious taste.\n\nThe price includes VAT and delivery.\n\nFrom our roastery to your cup… an experience that lets you taste the world through coffee.",
    brewStyles: ["premium"],
    price: 176,
    oldPrice: 256,
    category: "bundles",
    image: "/products/las-premium-box/box.webp",
    images: [
      "/products/las-premium-box/box.webp",
      "/products/las-premium-box/jars.webp",
      "/products/box-extras/stickers.webp",
      "/products/box-extras/straw-2.webp",
      "/products/box-extras/cookies-brownie.webp",
      "/products/box-extras/glass.webp",
    ],
    specs: [
      "يضم البوكس ثلاثة أنواع من المحاصيل، بوزن 125 جرام لكل محصول:",
      "ميلو يلو (Mellow Yellow) – إنفيوجن (Infusion).",
      "كولومبي فراولة (Colombian Strawberry) – إنفيوجن (Infusion).",
      "يمني فاخر (Premium Yemeni).",
      "كاسة زجاجية.",
      "مصاصة ستيل.",
      "مجموعة استيكرات LAS.",
      "ميني براوني.",
      "ميني كوكيز.",
    ],
    specsEn: [
      "The box holds three coffees, 125 g each:",
      "Mellow Yellow – Infusion.",
      "Colombian Strawberry – Infusion.",
      "Premium Yemeni.",
      "A glass cup.",
      "A steel straw.",
      "A set of LAS stickers.",
      "Mini brownie.",
      "Mini cookies.",
    ],
    featured: true,
  },
  {
    id: "box-las",
    slug: "las-box",
    name: "LAS Box",
    nameEn: "LAS Box",
    description:
      "اصنع بوكسك بنفسك.\n\nاختر محصول الربع (250 جرام) ومحصول الثمن (125 جرام) من محاصيلنا، ويصلك معهما كاسة زجاجية ومصاصة وأكواب ورقية وكوكيز ميني واستيكرات لاس.\n\nالصور للتوضيح، والمحاصيل حسب اختيارك.",
    descriptionEn:
      "Build your own box.\n\nPick one 250 g coffee and one 125 g coffee from our selection, and receive them with a glass cup, a straw, paper cups, mini cookies and LAS stickers.\n\nPhotos are for illustration; the coffees are the ones you choose.",
    price: 119,
    oldPrice: 160,
    category: "bundles",
    image: "/products/las-box/box-3.webp",
    images: ["/products/las-box/box-3.webp", "/products/las-box/contents-2.webp"],
    bundle: {
      quarter: ["uganda-rwenzori", "hambela-natural", "monte-natural", "salvador-la-majada"],
      eighth: ["colombia-melo-yelo", "colombia-strawberry", "yemeni-premium"],
    },
    specs: [
      "ثمن (125 جرام): محصول من اختيارك.",
      "ربع (250 جرام): محصول من اختيارك.",
      "كاسة زجاجية.",
      "مصاصة ستيل.",
      "4 أكواب ورقية.",
      "مجموعة استيكرات LAS.",
      "كوكيز ميني.",
    ],
    specsEn: [
      "One 125 g coffee of your choice.",
      "One 250 g coffee of your choice.",
      "A glass cup.",
      "A steel straw.",
      "4 paper cups.",
      "A set of LAS stickers.",
      "Mini cookies.",
    ],
    featured: true,
  },
];

export function isBeanProduct(product: Product): boolean {
  return product.category === "coffee";
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getProductsByCategory(category: CategoryId): Product[] {
  return PRODUCTS.filter((p) => p.category === category && !p.hidden);
}

export function getFeaturedProducts(): Product[] {
  return PRODUCTS.filter((p) => p.featured && !p.hidden);
}

export function getAllProductSlugs(): string[] {
  return PRODUCTS.map((p) => p.slug);
}

export function localized(text: LocalizedText | undefined, locale: "ar" | "en"): string {
  if (!text) return "";
  return locale === "en" ? text.en || text.ar : text.ar;
}

export function getBeanWeights(product: Product): BeanWeight[] {
  return product.weights?.length ? product.weights : BEAN_WEIGHTS;
}

export function getCatalogPrice(product: Product): number {
  return getCatalogWeight(product)?.price ?? product.price;
}

export function getCatalogWeight(product: Product): BeanWeight | undefined {
  if (!product.weights?.length) return undefined;
  const priced = product.weights.filter((w) => (w.price ?? 0) > 0);
  return priced.find((w) => w.id === "250g") ?? priced[0];
}

export function hasKilogramOption(product: Product): boolean {
  return Boolean(product.weights?.some((w) => w.id === "1kg"));
}

export function getOriginCountry(product: Product, locale: "ar" | "en"): string {
  const origin = localized(product.coffeeProfile?.origin, locale);
  if (!origin) return "";
  return origin.split(/\s*[—–-]\s*/)[0]?.trim() || origin;
}

/** The coffee list alternates a 250 g coffee and a 125 g coffee until both run out (cheapest first within each size). */
export function sortBeanProducts(products: Product[], locale: "ar" | "en"): Product[] {
  const sorted = [...products].sort((a, b) => {
    const priceCmp = getCatalogPrice(a) - getCatalogPrice(b);
    if (priceCmp !== 0) return priceCmp;
    return getOriginCountry(a, locale).localeCompare(
      getOriginCountry(b, locale),
      locale === "en" ? "en" : "ar",
      { sensitivity: "base" },
    );
  });
  const eighths = sorted.filter((p) => p.weights?.[0]?.id === "125g");
  const quarters = sorted.filter((p) => p.weights?.[0]?.id !== "125g");
  const mixed: Product[] = [];
  for (let i = 0; i < Math.max(quarters.length, eighths.length); i++) {
    if (quarters[i]) mixed.push(quarters[i]);
    if (eighths[i]) mixed.push(eighths[i]);
  }
  return mixed;
}

/** The discount in whole percent from the price before and after (0 when there is no earlier price). */
export function discountPercent(product: { price: number; oldPrice?: number }): number {
  const { price, oldPrice } = product;
  return oldPrice && oldPrice > price && price > 0 ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
}
