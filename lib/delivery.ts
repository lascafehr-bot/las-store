// Optional delivery extras: the Saudi National Address short code and the customer's map location.
// They are saved inside the order's notes as two readable lines (so staff and the emails show them without any new
// database column), and read back from there when the Aramex shipment is created.

const SHORT_CODE = /^[A-Z]{4}[0-9]{4}$/;
const CODE_LINE = /\[رمز العنوان الوطني: ([A-Z]{4}[0-9]{4})\]/;
const GEO_LINE = /\[الموقع: https:\/\/www\.google\.com\/maps\?q=(-?[0-9]{1,3}\.[0-9]{3,6}),(-?[0-9]{1,3}\.[0-9]{3,6})\]/;

/** "raaa 1234" -> "RAAA1234"; null when it is not 4 letters + 4 digits. */
export function normalizeShortCode(input: string): string | null {
  const s = (input ?? "").toUpperCase().replace(/[\s-]/g, "");
  return SHORT_CODE.test(s) ? s : null;
}

export type GeoPoint = { lat: number; lng: number };

/** A point that is plausibly inside Saudi Arabia (rough box), with finite numbers. */
export function isSaudiPoint(p: unknown): p is GeoPoint {
  if (!p || typeof p !== "object") return false;
  const { lat, lng } = p as Record<string, unknown>;
  return typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) && lat >= 16 && lat <= 33 && lng >= 34 && lng <= 56;
}

const round = (n: number) => n.toFixed(5);

/** The customer's own notes plus the extras, 500 characters at most (the extras are never cut). */
export function buildNotes(notes: string, shortCode: string | null, point: GeoPoint | null): string {
  const extras = [
    shortCode ? `[رمز العنوان الوطني: ${shortCode}]` : "",
    point ? `[الموقع: https://www.google.com/maps?q=${round(point.lat)},${round(point.lng)}]` : "",
  ].filter(Boolean);
  const tail = extras.join("\n");
  const room = 500 - (tail ? tail.length + 1 : 0);
  const own = (notes ?? "").replace(/\[(?:رمز العنوان الوطني|الموقع):[^\]]*\]/g, "").trim().slice(0, Math.max(0, room));
  return [own, tail].filter(Boolean).join("\n");
}

export function readExtras(notes: string): { shortCode: string | null; point: GeoPoint | null } {
  const code = CODE_LINE.exec(notes ?? "")?.[1] ?? null;
  const g = GEO_LINE.exec(notes ?? "");
  const point = g ? { lat: Number(g[1]), lng: Number(g[2]) } : null;
  return { shortCode: code, point: point && isSaudiPoint(point) ? point : null };
}

// ---- delivery fee ---------------------------------------------------------------------------------------------------
// Free from SAR 100 of products (100 itself is free); below that the order pays a flat fee. The server adds the fee to the
// amount sent to the payment gateway and saves it as an order line; the browser only displays it.
export const FREE_DELIVERY_FROM = 100;
export const DELIVERY_FEE = 25;
export const DELIVERY_FEE_NAME = "رسوم التوصيل / Delivery fee";

export type FeeLine = { name: string; price: number; quantity: number };

/** What the courier's products add up to. Frozen cookies (LAS's own free delivery) are left out, as is the fee line. */
export const courierSubtotal = (lines: FeeLine[]): number =>
  Math.round(lines.filter((l) => !isOwnDeliveryItem(l.name) && !isDeliveryFeeItem(l.name)).reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100;

/**
 * The delivery fee of an order. Cookies always travel free and do not count: the rest of the order pays the fee unless it
 * reaches the free-delivery amount on its own. Cookies alone (or an empty cart) pay nothing.
 */
export function deliveryFee(lines: FeeLine[]): number {
  const subtotal = courierSubtotal(lines);
  return subtotal > 0 && subtotal < FREE_DELIVERY_FROM ? DELIVERY_FEE : 0;
}

/** True for the order line that holds the fee (it must not count as a product, e.g. in the parcel's weight). */
export const isDeliveryFeeItem = (name: string): boolean => (name ?? "").startsWith("رسوم التوصيل") || (name ?? "").startsWith("طلب تجريبي") || (name ?? "").startsWith("كود مجاني") || (name ?? "").startsWith("كود الريال");

// ---- products delivered only to some cities (e.g. frozen goods) ------------------------------------------------------
import { CITY_ALIASES, SAUDI_CITIES } from "./cities";
import { PRODUCTS, getCatalogPrice, getProductBySlug, type Product } from "./products";

/** A city as the list names it (Arabic): handles the usual alternative spellings and the English names. */
export function normalizeCity(city: string): string {
  const c = (city ?? "").replace(/\s+/g, " ").trim();
  const byAlias = CITY_ALIASES[c] ?? c;
  return SAUDI_CITIES.find((x) => x.ar === byAlias || x.en.toLowerCase() === byAlias.toLowerCase())?.ar ?? byAlias;
}

/** The cities every restricted product in the cart can be delivered to, or null when nothing in the cart is restricted. */
export function citiesAllowedFor(
  slugs: string[],
  lookup: (slug: string) => { deliveryCities?: string[] } | undefined = getProductBySlug,
): string[] | null {
  let allowed: string[] | null = null;
  for (const slug of slugs) {
    const only = lookup(slug)?.deliveryCities;
    if (only?.length) allowed = allowed ? allowed.filter((c) => only.includes(c)) : [...only];
  }
  return allowed;
}

export const cityIsAllowed = (city: string, allowed: string[] | null): boolean => !allowed || allowed.includes(normalizeCity(city));

// ---- who delivers: Aramex, LAS itself, or both ------------------------------------------------------------------------
/** True for an order line (Arabic or English name, with or without options) of a product LAS delivers itself. */
export const isOwnDeliveryItem = (name: string): boolean =>
  PRODUCTS.some((p) => p.ownDelivery && [p.name, p.nameEn].some((n) => n && (name ?? "").startsWith(n)));

export type Carrier = "aramex" | "own" | "both";

/** Who carries an order with these line names (the delivery-fee line does not count). */
export function carrierFor(names: string[]): Carrier {
  const goods = names.filter((n) => !isDeliveryFeeItem(n));
  const own = goods.filter(isOwnDeliveryItem).length;
  if (!own) return "aramex";
  return own === goods.length ? "own" : "both";
}

// ---- "add this to get free delivery" ----------------------------------------------------------------------------------
/**
 * Up to two products to offer in the cart: first the cheapest ones that reach free delivery on their own, then the
 * dearest of the rest. Only products that can be added in one tap (no colour, size or box choices), that are not
 * already in the cart and that go anywhere (so not the frozen cookies).
 */
export function freeDeliverySuggestions(subtotal: number, slugsInCart: string[], limit = 2): Product[] {
  const missing = FREE_DELIVERY_FROM - subtotal;
  if (missing <= 0) return [];
  const price = (p: Product) => getCatalogPrice(p);
  const offer = PRODUCTS.filter(
    (p) => price(p) > 0 && p.category !== "bundles" && !p.bundle && !p.sizes && !p.colors && !p.ownDelivery && !p.deliveryCities && !slugsInCart.includes(p.slug),
  );
  const enough = offer.filter((p) => price(p) >= missing).sort((a, b) => price(a) - price(b));
  const rest = offer.filter((p) => price(p) < missing).sort((a, b) => price(b) - price(a));
  return [...enough, ...rest].slice(0, limit);
}
