import type { CategoryId } from "./config";
import { CATEGORIES, POLICIES, STORE_CONFIG } from "./config";
import type { Product } from "./products";

export type Locale = "ar" | "en";

export const LOCALES: { id: Locale; label: string }[] = [
  { id: "ar", label: "عربي" },
  { id: "en", label: "EN" },
];

const messages = {
  ar: {
    cart: "السلة",
    wholesale: "لبيع الجملة",
    wholesaleWaiting: "بانتظار باقي التفاصيل من قبلكم",
    headerDescription: "Taste the World Through the Coffee",
    menu: "القائمة",
    menuClose: "إغلاق",
    menuWebsite: "الموقع الرئيسي",
    learnMore: "اعرف المزيد",
    ourWebsite: "موقعنا الرئيسي",
    all: "الكل",
    viewAll: "عرض الكل",
    noProductsInCategory: "لا توجد منتجات في هذا التصنيف حالياً.",
    addToCart: "أضف إلى السلة",
    addedToCart: "✓ تمت الإضافة",
    chooseColor: "اختر اللون ←",
    backToProducts: "← العودة للمنتجات",
    specs: "المواصفات",
    orderViaSite: "الطلب عبر الموقع",
    orderViaSiteDesc: "أضف للسلة وأكمل الطلب والدفع هنا. واتساب متاح بعد التأكيد للمتابعة فقط.",
    color: "اللون",
    footerStore: "المتجر",
    footerProducts: "منتجات لاس",
    footerWholesale: "لبيع الجملة",
    footerPolicies: "السياسات",
    footerContact: "تواصل بنا",
    comingSoon: "يحدد لاحقا",
    cartTitle: "سلة التسوق",
    cartEmpty: "سلتك فارغة",
    cartEmptyDesc: "أضف منتجات من المتجر للمتابعة.",
    browseProducts: "تصفّح المنتجات",
    remove: "حذف",
    orderSummary: "ملخص الطلب",
    productsSubtotal: "المنتجات",
    discountBadge: "خصم {pct}%",
    pickQuarter: "اختر محصول الربع (250 جرام)",
    pickEighth: "اختر محصول الثمن (125 جرام)",
    pickBoth: "اختر المحصولين لإضافة البوكس إلى السلة.",
    quarterWord: "ربع",
    eighthWord: "ثمن",
    onlyCities: "يحتوي طلبك على منتج يُوصَّل إلى {cities} فقط. اختر إحدى هذه المدن أو احذف المنتج من السلة.",
    deliveryCitiesNote: "التوصيل متاح إلى {cities} فقط.",
    deliveryRow: "التوصيل",
    deliveryFree: "مجاني",
    deliveryByAramex: "التوصيل عبر أرامكس (Aramex)",
    deliveryRule: "التوصيل مجاني للطلبات من 100 ريال فأكثر، وبرسوم 19 ريالاً للطلبات الأقل.",
    addForFreeDelivery: "أضف {amount} للحصول على توصيل مجاني",
    shippedByAramex: "سيصلك طلبك عبر أرامكس.",
    total: "المجموع",
    checkoutNote: "يتم الطلب والدفع عبر الموقع. واتساب للمتابعة بعد تأكيد الطلب.",
    checkout: "إتمام الطلب",
    checkoutTitle: "إتمام الطلب",
    checkoutSubtitle: "أدخل بياناتك وأكمل الطلب عبر الموقع",
    customerDetails: "بيانات العميل",
    fullName: "الاسم الكامل *",
    phone: "رقم الجوال *",
    email: "البريد الإلكتروني",
    delivery: "التوصيل",
    city: "المدينة *",
    address: "عنوان التوصيل *",
    notes: "ملاحظات",
    notesPlaceholder: "أي ملاحظات على الطلب (اختياري)",
    payment: "الدفع",
    paymentDemo: "دفع آمن",
    paymentDemoDesc:
      " ستنتقل إلى صفحة الدفع الآمنة الخاصة بـ AlinmaPay لإتمام الدفع بالبطاقة. لا يتم تخزين بيانات بطاقتك لدينا.",
    paymentSimulated: "✓ الدفع بالبطاقة عبر AlinmaPay",
    confirmOrder: "تأكيد الطلب والدفع",
    confirming: "جاري التأكيد...",
    checkoutFooter: "بعد الطلب يمكنك متابعة التفاصيل عبر واتساب: تأكيد المحتوى، مدة التوصيل، والملاحظات.",
    emptyCartCheckout: "لا توجد منتجات في السلة.",
    errorNamePhone: "يرجى إدخال الاسم ورقم الجوال.",
    errorPhone: "يرجى إدخال رقم جوال سعودي صحيح (مثال: 0554789837).",
    selectCity: "اختر المدينة",
    otherCity: "مدينة أخرى",
    otherCityLabel: "اسم المدينة *",
    addressHint: "الحي، الشارع، رقم المبنى — مثال: حي الملقا، طريق الإمام سعود بن فيصل، مبنى 12",
    useLocation: "📍 استخدم موقعي الحالي (اختياري)",
    updateLocation: "📍 حدّث موقعي",
    locating: "جاري تحديد الموقع...",
    locationSaved: "تم حفظ موقعك لمساعدة المندوب.",
    removeLocation: "إزالة",
    locationFailed: "تعذّر تحديد الموقع. يمكنك المتابعة بكتابة العنوان.",
    shortCodeLabel: "رمز العنوان الوطني (اختياري)",
    shortCodeHint: "4 أحرف و4 أرقام، مثل RAAA1234. يساعد المندوب على الوصول بدقة.",
    errorShortCode: "رمز العنوان الوطني غير صحيح. اكتب 4 أحرف إنجليزية ثم 4 أرقام، أو اتركه فارغاً.",
    errorDelivery: "يرجى إدخال المدينة وعنوان التوصيل.",
    errorPayment: "تعذّر بدء عملية الدفع. يرجى المحاولة مرة أخرى.",
    errorCartInvalid: "تعذّر التحقق من محتوى السلة. يرجى تحديث السلة والمحاولة مرة أخرى.",
    paymentChecking: "جاري التحقق من الدفع...",
    paymentPendingTitle: "الدفع قيد المعالجة",
    paymentPendingDesc: "لم يصلنا تأكيد الدفع بعد. لا تُعد الدفع، سنؤكد طلبك فور وصول النتيجة.",
    paymentFailedTitle: "لم تتم عملية الدفع",
    paymentFailedDesc: "لم يتم خصم أي مبلغ لهذا الطلب. سلتك محفوظة ويمكنك المحاولة مرة أخرى.",
    paymentCancelledTitle: "تم إلغاء الدفع",
    paymentReviewTitle: "الطلب قيد المراجعة",
    paymentReviewDesc: "تعذّر مطابقة الدفع تلقائياً. يرجى التواصل معنا وذكر رقم الطلب.",
    tryAgain: "العودة للدفع",
    orderConfirmed: "تم تأكيد طلبك",
    orderNumber: "رقم الطلب:",
    orderDetails: "تفاصيل الطلب",
    customer: "العميل:",
    deliveryLabel: "التوصيل:",
    whatsappFollowUp: "متابعة عبر واتساب",
    whatsappFollowUpDesc: "واتساب للمتابعة فقط — لتأكيد محتوى الطلب، مدة التوصيل، وأي ملاحظات.",
    whatsappFollowUpBtn: "متابعة الطلب عبر واتساب",
    emailFollowUp: "أو راسلنا على البريد:",
    continueShopping: "متابعة التسوّق",
    orderNotFound: "لم يتم العثور على الطلب.",
    backToStore: "العودة للمتجر",
    notFound: "الصفحة غير موجودة",
    backHome: "العودة للمتجر",
    priceByWeight: "يُحدَّد حسب الوزن",
    fullDescription: "الوصف الكامل",
    options: "الخيارات",
    weight: "الوزن",
    buyNow: "اشترِ الآن",
    origin: "المنشأ",
    altitude: "الارتفاع",
    process: "طريقة المعالجة",
    roastNotes: "ملاحظات التحميص",
    flavors: "النكهات المتوقعة",
    aboutProcess: "عن المعالجة",
    variety: "السلالة",
    availableKg: "يتوفر 1كغم",
    roastLevel: "درجة التحميص",
    brewMethod: "التحضير",
  },
  en: {
    cart: "Cart",
    wholesale: "Wholesale & Partners",
    wholesaleWaiting: "Waiting for the remaining details from you",
    headerDescription: "Taste the World Through the Coffee",
    menu: "Menu",
    menuClose: "Close",
    menuWebsite: "Main website",
    learnMore: "Learn more",
    ourWebsite: "Our main website",
    all: "All",
    viewAll: "View all",
    noProductsInCategory: "No products in this category yet.",
    addToCart: "Add to cart",
    addedToCart: "✓ Added",
    chooseColor: "Choose color →",
    backToProducts: "← Back to products",
    specs: "Specifications",
    orderViaSite: "Order online",
    orderViaSiteDesc:
      "Add to cart and complete checkout here. WhatsApp is available after confirmation for follow-up only.",
    color: "Color",
    footerStore: "Store",
    footerProducts: "LAS Products",
    footerWholesale: "Wholesale & Partners",
    footerPolicies: "Policies",
    footerContact: "Contact us",
    comingSoon: "To be determined",
    cartTitle: "Shopping cart",
    cartEmpty: "Your cart is empty",
    cartEmptyDesc: "Add products from the store to continue.",
    browseProducts: "Browse products",
    remove: "Remove",
    orderSummary: "Order summary",
    productsSubtotal: "Items",
    discountBadge: "{pct}% off",
    pickQuarter: "Choose your 250 g coffee",
    pickEighth: "Choose your 125 g coffee",
    pickBoth: "Choose both coffees to add the box to your cart.",
    quarterWord: "250 g",
    eighthWord: "125 g",
    onlyCities: "Your order has an item that is delivered to {cities} only. Choose one of these cities or remove the item from your cart.",
    deliveryCitiesNote: "Delivery is available to {cities} only.",
    deliveryRow: "Delivery",
    deliveryFree: "Free",
    deliveryByAramex: "Delivery by Aramex",
    deliveryRule: "Delivery is free on orders of SAR 100 or more, and SAR 19 on smaller orders.",
    addForFreeDelivery: "Add {amount} more for free delivery",
    shippedByAramex: "Your order will be delivered by Aramex.",
    total: "Total",
    checkoutNote: "Order and pay on the website. WhatsApp for follow-up after confirmation.",
    checkout: "Checkout",
    checkoutTitle: "Checkout",
    checkoutSubtitle: "Enter your details and complete your order",
    customerDetails: "Customer details",
    fullName: "Full name *",
    phone: "Mobile number *",
    email: "Email",
    delivery: "Delivery",
    city: "City *",
    address: "Delivery address *",
    notes: "Notes",
    notesPlaceholder: "Any notes for your order (optional)",
    payment: "Payment",
    paymentDemo: "Secure payment",
    paymentDemoDesc:
      " You will be taken to AlinmaPay's secure payment page to pay by card. Your card details are never stored by us.",
    paymentSimulated: "✓ Card payment via AlinmaPay",
    confirmOrder: "Confirm order & pay",
    confirming: "Confirming...",
    checkoutFooter: "After ordering you can follow up on WhatsApp: order confirmation, delivery time, and notes.",
    emptyCartCheckout: "No items in cart.",
    errorNamePhone: "Please enter your name and mobile number.",
    errorPhone: "Please enter a valid Saudi mobile number (for example 0554789837).",
    selectCity: "Select a city",
    otherCity: "Other city",
    otherCityLabel: "City name *",
    addressHint: "District, street, building number — e.g. Al Malqa, Imam Saud bin Faisal Rd, building 12",
    useLocation: "📍 Use my current location (optional)",
    updateLocation: "📍 Update my location",
    locating: "Finding your location...",
    locationSaved: "Your location is saved to help the courier.",
    removeLocation: "Remove",
    locationFailed: "Could not get your location. You can continue by typing the address.",
    shortCodeLabel: "National Address short code (optional)",
    shortCodeHint: "4 letters and 4 digits, like RAAA1234. It helps the courier find you exactly.",
    errorShortCode: "The National Address code is not valid. Use 4 English letters then 4 digits, or leave it empty.",
    errorDelivery: "Please enter city and delivery address.",
    errorPayment: "We could not start the payment. Please try again.",
    errorCartInvalid: "We could not verify your cart. Please refresh your cart and try again.",
    paymentChecking: "Verifying your payment...",
    paymentPendingTitle: "Payment is being processed",
    paymentPendingDesc: "We have not received the payment result yet. Please do not pay again; we will confirm your order as soon as it arrives.",
    paymentFailedTitle: "Payment was not completed",
    paymentFailedDesc: "No amount was charged for this order. Your cart is saved and you can try again.",
    paymentCancelledTitle: "Payment cancelled",
    paymentReviewTitle: "Order under review",
    paymentReviewDesc: "We could not match the payment automatically. Please contact us and quote your order number.",
    tryAgain: "Back to checkout",
    orderConfirmed: "Order confirmed",
    orderNumber: "Order number:",
    orderDetails: "Order details",
    customer: "Customer:",
    deliveryLabel: "Delivery:",
    whatsappFollowUp: "Follow up on WhatsApp",
    whatsappFollowUpDesc:
      "WhatsApp for follow-up only — to confirm order contents, delivery time, and any notes.",
    whatsappFollowUpBtn: "Follow up on WhatsApp",
    emailFollowUp: "Or email us at:",
    continueShopping: "Continue shopping",
    orderNotFound: "Order not found.",
    backToStore: "Back to store",
    notFound: "Page not found",
    backHome: "Back to store",
    priceByWeight: "Determined by weight",
    fullDescription: "Full description",
    options: "Options",
    weight: "Weight",
    buyNow: "Buy now",
    origin: "Origin",
    altitude: "Altitude",
    process: "Process",
    roastNotes: "Roast notes",
    flavors: "Expected flavors",
    aboutProcess: "About processing",
    variety: "Variety",
    availableKg: "1kg also available",
    roastLevel: "Roast level",
    brewMethod: "Brew",
  },
} as const;

export type MessageKey = keyof typeof messages.ar;

export function translate(locale: Locale, key: MessageKey): string {
  return messages[locale][key];
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

export function formatPrice(sar: number, locale: Locale): string {
  if (sar <= 0) return "";
  const amount = formatNumber(sar);
  return locale === "en" ? `SAR ${amount}` : `${amount} ر.س`;
}

export function getProductName(product: Product, locale: Locale): string {
  return locale === "en" ? product.nameEn : product.name;
}

export function getProductDescription(product: Product, locale: Locale): string {
  if (locale === "en") return product.descriptionEn || product.description;
  return product.description;
}

export function getCategoryLabel(
  categoryId: CategoryId,
  locale: Locale,
  variant: "section" | "pill" = "section",
): string {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return categoryId;
  if (locale === "en") return variant === "pill" ? cat.pillLabelEn : cat.labelEn;
  return variant === "pill" ? cat.pillLabel : cat.label;
}

export function getPolicyTitle(slug: string, locale: Locale): string {
  const policy = Object.values(POLICIES).find((p) => p.slug === slug);
  if (!policy) return slug;
  return locale === "en" ? policy.titleEn : policy.title;
}

export function getStoreTagline(locale: Locale): string {
  return locale === "en" ? STORE_CONFIG.taglineEn : STORE_CONFIG.tagline;
}

export function localeDir(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
