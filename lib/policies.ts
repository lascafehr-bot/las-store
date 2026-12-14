import type { Locale } from "./i18n";

export const POLICY_CONTENT: Record<
  string,
  { ar: string[]; en: string[] }
> = {
  returns: {
    ar: [
      "خلال 24 ساعة الاستبدال والاسترجاع، بشرط أن يكون المنتج بحالته الأصلية وغير مفتوح",
      "لا يُقبل استرجاع المنتجات المفتوحة إلا في حال عيب مصنعي أو خطأ من المتجر",
      "في حال العيب أو الخطأ: يتحمل المتجر تكلفة الشحن والاستبدال بالكامل",
      "معالجة الطلبات خلال 3-5 أيام عمل، واسترداد المبلغ بنفس وسيلة الدفع خلال 14 يوم عمل",
      "لا يوجد استرجاع ولا استبدال للكوكيز",
    ],
    en: [
      "Exchange and returns within 24 hours of receipt, provided the product is in its original, unopened condition.",
      "Opened products cannot be returned except in the case of a manufacturing defect or a store error.",
      "In case of a defect or error, the store covers shipping and replacement costs in full.",
      "Requests are processed within 3–5 business days, and refunds are issued via the same payment method within 14 business days.",
      "Cookies cannot be returned or exchanged.",
    ],
  },
  shipping: {
    ar: [
      "مدة التوصيل: 2-4 أيام عمل داخل المدن الرئيسية، 3-7 أيام خارجها",
      "يتم التوصيل عبر شركة أرامكس (Aramex)، ما عدا الكوكيز المجمد فنوصله بأنفسنا خلال 3 أيام في جدة والرياض فقط، وتوصيله مجاني ولا يشمل باقي منتجات الطلب",
      "التوصيل مجاني للطلبات من 100 ريال فأكثر داخل المملكة، وتُضاف رسوم توصيل 19 ريالاً للطلبات الأقل من 100 ريال، ولا يُحسب الكوكيز ضمن هذا المبلغ",
      "الشحن والتوصيل عبر أرامكس حسب سياسة شركة أرامكس",
    ],
    en: [
      "Delivery time: 2–4 business days in major cities, 3–7 days elsewhere.",
      "Delivery is carried out by Aramex, except frozen cookies, which we deliver ourselves within 3 days, in Jeddah and Riyadh only; their delivery is free, and this does not extend to the other products in the order.",
      "Delivery is free on orders of SAR 100 or more within Saudi Arabia, and a delivery fee of SAR 19 applies to orders under SAR 100; cookies do not count towards this amount.",
      "Shipping and delivery by Aramex follow Aramex's company policy.",
    ],
  },
  privacy: {
    ar: [
      "جمع البيانات الأساسية فقط (الاسم، الجوال، البريد، عنوان الشحن) لإتمام الطلبات",
      "عدم مشاركة بيانات العملاء مع طرف ثالث لأغراض تسويقية دون موافقة صريحة",
    ],
    en: [
      "Only essential data is collected (name, mobile, email, shipping address) to fulfill orders.",
      "Customer data is not shared with third parties for marketing without explicit consent.",
    ],
  },
};

export function getPolicyItems(slug: string, locale: Locale): string[] {
  const content = POLICY_CONTENT[slug];
  if (!content) return [];
  return locale === "en" ? content.en : content.ar;
}
