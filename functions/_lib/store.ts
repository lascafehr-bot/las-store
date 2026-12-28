// Server-side order persistence (Supabase PostgREST with the service-role key) and pricing.
import { DELIVERY_FEE_NAME, deliveryFee } from "../../lib/delivery";
import { getBeanWeights, getProductBySlug, isBeanProduct } from "../../lib/products";
import type { Env } from "./env";
import { formatAmount, gatewayLabel, INQUIRY_REQUEST_ERROR_CODES, inquirePayment } from "./alinmapay";
import { queryClickPay } from "./clickpay";
import { notifyOrderSettled, type EmailOrder } from "./email";
import type { ShippingOrder } from "./aramex";

export type ClientItem = { slug: string; color?: string; weight?: string; quantity: number; picks?: { quarter?: unknown; eighth?: unknown } };
export type PricedItem = { name: string; unit_price: number; quantity: number; slug: string; options: string };

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Prices always come from the catalog on the server; the browser's prices are ignored. */
export function priceItems(items: ClientItem[]): { items: PricedItem[]; total: number } {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new HttpError(400, "invalid_cart");
  }
  const priced = items.map((raw) => {
    const quantity = Number(raw.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new HttpError(400, "invalid_cart");
    const product = typeof raw.slug === "string" ? getProductBySlug(raw.slug) : undefined;
    if (!product || product.hidden) throw new HttpError(400, "invalid_cart");

    let unit = product.price;
    if (isBeanProduct(product)) {
      const weight = getBeanWeights(product).find((w) => w.label === raw.weight || w.labelEn === raw.weight);
      if (!weight) throw new HttpError(400, "invalid_cart");
      unit = weight.price ?? 0;
    } else if (product.sizes) {
      // The cart sends the chosen size in the `weight` field; it must be one of the product's own sizes.
      const size = product.sizes.find((s) => s.label === raw.weight || s.labelEn === raw.weight);
      if (!size) throw new HttpError(400, "invalid_cart");
      unit = size.price ?? product.price;
    }
    if (!(unit > 0)) throw new HttpError(400, "invalid_cart");

    let options = [raw.color, raw.weight].filter((v) => typeof v === "string" && v).join(" · ");
    if (product.bundle) {
      // Build-your-own box: exactly one allowed 250 g coffee and one allowed 125 g coffee; their names go on the order line.
      const q = typeof raw.picks?.quarter === "string" ? raw.picks.quarter : "";
      const e = typeof raw.picks?.eighth === "string" ? raw.picks.eighth : "";
      const quarter = product.bundle.quarter.includes(q) ? getProductBySlug(q) : undefined;
      const eighth = product.bundle.eighth.includes(e) ? getProductBySlug(e) : undefined;
      if (!quarter || !eighth) throw new HttpError(400, "invalid_cart");
      options = `ربع: ${quarter.name} · ثمن: ${eighth.name}`;
    }
    return { name: product.name, unit_price: unit, quantity, slug: product.slug, options };
  });
  const subtotal = Math.round(priced.reduce((sum, i) => sum + i.unit_price * i.quantity, 0) * 100) / 100;
  // Delivery is free from SAR 100 of products; below that the fee is its own order line, so every list and email adds up.
  const fee = deliveryFee(priced.map((i) => ({ name: i.name, price: i.unit_price, quantity: i.quantity })));
  if (fee > 0) priced.push({ name: DELIVERY_FEE_NAME, unit_price: fee, quantity: 1, slug: "delivery-fee", options: "" });
  return { items: priced, total: Math.round((subtotal + fee) * 100) / 100 };
}

export const TEST_ORDER_NAME = "طلب تجريبي / TEST ORDER";
export const TEST_ORDER_TOTAL = 1;

/**
 * A staff test order: with the right code the whole order costs SAR 1. The products stay on the order (at 0, so the lines
 * still add up) and one line holds the riyal. A wrong, expired or switched-off code is refused, never silently ignored,
 * so nobody pays the full price thinking the code worked.
 */
export function applyTestCode(
  priced: { items: PricedItem[]; total: number },
  code: string,
  env: { TEST_CODE?: string; TEST_CODE_UNTIL?: string },
  now: Date = new Date(),
): { items: PricedItem[]; total: number } {
  if (!code) return priced;
  const wanted = (env.TEST_CODE ?? "").trim().toUpperCase();
  const until = (env.TEST_CODE_UNTIL ?? "").trim();
  const today = new Date(now.getTime() + 3 * 3_600_000).toISOString().slice(0, 10); // Riyadh is UTC+3
  const on = wanted !== "" && /^\d{4}-\d{2}-\d{2}$/.test(until) && today <= until;
  if (!on || code.trim().toUpperCase() !== wanted) throw new HttpError(400, "invalid_code");
  const items = priced.items.filter((i) => i.slug !== "delivery-fee").map((i) => ({ ...i, unit_price: 0 }));
  items.push({ name: TEST_ORDER_NAME, unit_price: TEST_ORDER_TOTAL, quantity: 1, slug: "test-order", options: "" });
  return { items, total: TEST_ORDER_TOTAL };
}

export const FREE_ORDER_NAME = "كود مجاني / FREE CODE";
export const FREE_ORDER_GATEWAY = "free-code";
/** The most (SAR of products, delivery not counted) a gift code pays for; a bigger order is refused. */
export const FREE_CODE_LIMIT = 300;

/**
 * A marketing gift code: the whole order, delivery included, is free. Returns null when the code is not one of the gift
 * codes (or they are switched off or expired), so the caller can try it as another kind of code.
 */
export function applyFreeCode(
  priced: { items: PricedItem[]; total: number },
  code: string,
  env: { FREE_CODES?: string; FREE_CODES_UNTIL?: string },
  now: Date = new Date(),
): { items: PricedItem[]; total: number; code: string } | null {
  return applyGiftCode(priced, code, env.FREE_CODES, env.FREE_CODES_UNTIL, FREE_ORDER_NAME, 0, now);
}

export const ONE_SAR_ORDER_NAME = "كود الريال / 1 SAR CODE";

/** Like a gift code, but the whole order costs SAR 1, which the customer pays by card. */
export function applyOneSarCode(
  priced: { items: PricedItem[]; total: number },
  code: string,
  env: { ONE_SAR_CODES?: string; FREE_CODES_UNTIL?: string },
  now: Date = new Date(),
): { items: PricedItem[]; total: number; code: string } | null {
  return applyGiftCode(priced, code, env.ONE_SAR_CODES, env.FREE_CODES_UNTIL, ONE_SAR_ORDER_NAME, 1, now);
}

function applyGiftCode(
  priced: { items: PricedItem[]; total: number },
  code: string,
  list: string | undefined,
  lastDay: string | undefined,
  name: string,
  price: number,
  now: Date,
): { items: PricedItem[]; total: number; code: string } | null {
  const entered = code.trim().toUpperCase();
  const codes = (list ?? "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
  const until = (lastDay ?? "").trim();
  const today = new Date(now.getTime() + 3 * 3_600_000).toISOString().slice(0, 10); // Riyadh is UTC+3
  if (!entered || !codes.includes(entered) || !/^\d{4}-\d{2}-\d{2}$/.test(until) || today > until) return null;
  const goods = priced.items.filter((i) => i.slug !== "delivery-fee");
  if (goods.reduce((sum, i) => sum + i.unit_price * i.quantity, 0) > FREE_CODE_LIMIT) throw new HttpError(400, "code_limit");
  const items = goods.map((i) => ({ ...i, unit_price: 0 }));
  items.push({ name, unit_price: price, quantity: 1, slug: "gift-code", options: entered });
  return { items, total: price, code: entered };
}

/**
 * The order number for this try of a paid (SAR 1) code. A failed or cancelled payment does not use the code up, and
 * neither does one left unpaid: by the same checkout at once, by anyone else after 30 minutes. A paid one does.
 * Two people at the same moment get the same number, and the database keeps only one.
 */
export async function oneSarOrderNumber(env: Env, code: string, fingerprint: string): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const orderNumber = await freeOrderNumber(`${code}#${attempt}`);
    const prior = await getOrder(env, orderNumber);
    if (!prior) return orderNumber;
    const state = prior.payment_status === "pending" && prior.payment_reference ? await reconcileOrder(env, prior) : prior.payment_status;
    if (state === "failed" || state === "cancelled") continue;
    const abandoned = prior.checkout_fingerprint === fingerprint || Date.now() - Date.parse(prior.created_at) > 30 * 60_000;
    if (state !== "pending" || !abandoned) break;
  }
  throw new HttpError(400, "invalid_code");
}

/**
 * The one order number a gift code can ever have. Order numbers are unique in the database, so this is what makes a code
 * work only once, even if two people send it at the same moment.
 */
export async function freeOrderNumber(code: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  const hex = Array.from(new Uint8Array(digest).slice(0, 5), (b) => b.toString(16).padStart(2, "0")).join("");
  return `LAS00000000${hex.toUpperCase()}`;
}

/** Merchant order id: alphanumeric only (guide §4.1: avoid spaces and special characters). */
export function newOrderNumber(): string {
  const d = new Date();
  const date = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `LAS${date}${rand}`;
}

export async function rest<T = unknown>(env: Env, path: string, init: RequestInit & { prefer?: string } = {}): Promise<T | null> {
  const { prefer, ...rest } = init;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...rest,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      // Legacy service_role keys are JWTs and go in both headers. The newer sb_secret_… keys are NOT JWTs:
      // Supabase documents them as apikey-header only, so no Authorization header is sent for those.
      ...(env.SUPABASE_SERVICE_ROLE_KEY.startsWith("eyJ") ? { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } : {}),
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Supabase ${path.split("?")[0]} failed (HTTP ${res.status})`);
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : null;
}

export type StoredOrder = {
  order_number: string;
  total_amount: string | number;
  payment_status: "pending" | "paid" | "failed" | "cancelled" | "review";
  payment_reference: string;
  checkout_fingerprint: string | null;
  created_at: string;
  payment_gateway?: string;
};

export type Provider = "alinmapay" | "clickpay";

/** The gateway new orders are paid with. */
export function activeProvider(env: Env): Provider {
  return env.PAYMENT_GATEWAY === "clickpay" ? "clickpay" : "alinmapay";
}

/** The gateway one order was paid with: it stays with the order even after the store switches. */
export function providerOf(order: { payment_gateway?: string }): Provider {
  return order.payment_gateway?.startsWith("clickpay") ? "clickpay" : "alinmapay";
}

/** Recorded on each order so test payments are never mistaken for real ones. */
function labelFor(env: Env, provider: Provider): string {
  if (provider === "clickpay") return env.CLICKPAY_ENV === "production" ? "clickpay" : "clickpay-sandbox";
  return gatewayLabel(env);
}

const ORDER_COLUMNS = "order_number,total_amount,payment_status,payment_reference,checkout_fingerprint,created_at,payment_gateway";

/**
 * Identifies "the same checkout": same phone, same cart, same total. Used to stop a customer who already
 * paid (but closed the tab, so the cart was never cleared) from paying for the same cart twice.
 */
export async function checkoutFingerprint(phone: string, items: PricedItem[], total: number): Promise<string> {
  const lines = items.map((i) => `${i.slug}|${i.options}|${i.quantity}`).sort().join(";");
  const data = new TextEncoder().encode(`${phone.replace(/\D/g, "")}#${lines}#${total.toFixed(2)}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function findRecentOrders(env: Env, fingerprint: string, minutes = 30): Promise<StoredOrder[]> {
  if (!/^[0-9a-f]{64}$/.test(fingerprint)) return [];
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const rows = await rest<StoredOrder[]>(
    env,
    `orders?checkout_fingerprint=eq.${fingerprint}&created_at=gte.${since}&select=${ORDER_COLUMNS}&order=created_at.desc&limit=5`,
  );
  return rows ?? [];
}

export async function createOrder(
  env: Env,
  o: {
    orderNumber: string;
    name: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    notes: string;
    total: number;
    items: PricedItem[];
    fingerprint: string;
    gateway?: string;
  },
): Promise<void> {
  await rest(env, "rpc/store_create_order", {
    method: "POST",
    body: JSON.stringify({
      p_order_number: o.orderNumber,
      p_full_name: o.name,
      p_email: o.email,
      p_phone: o.phone,
      p_city: o.city,
      p_address: o.address,
      p_notes: o.notes,
      p_total: o.total,
      p_fingerprint: o.fingerprint,
      p_gateway: o.gateway ?? labelFor(env, activeProvider(env)),
      p_items: o.items.map((i) => ({
        name: i.options ? `${i.name} (${i.options})` : i.name,
        quantity: i.quantity,
        unit_price: i.unit_price,
      })),
    }),
  });
}

export async function getOrder(env: Env, orderNumber: string): Promise<StoredOrder | null> {
  if (!/^LAS[0-9]{8}[0-9A-F]{10}$/.test(orderNumber)) return null;
  const rows = await rest<StoredOrder[]>(
    env,
    `orders?order_number=eq.${orderNumber}&select=${ORDER_COLUMNS}&limit=1`,
  );
  return rows?.[0] ?? null;
}

export async function setPaymentReference(env: Env, orderNumber: string, transactionId: string): Promise<void> {
  await rest(env, `orders?order_number=eq.${orderNumber}&payment_status=eq.pending`, {
    method: "PATCH",
    body: JSON.stringify({ payment_reference: transactionId }),
  });
}

/**
 * Atomically "claims" the right to ask AlinmaPay about an order, at most once per `minSeconds`.
 * Stops anyone hammering the public status endpoint from turning into a flood of gateway calls.
 */
export async function claimInquiry(env: Env, orderNumber: string, minSeconds: number): Promise<boolean> {
  const cutoff = new Date(Date.now() - minSeconds * 1000).toISOString();
  const rows = await rest<unknown[]>(
    env,
    `orders?order_number=eq.${orderNumber}&payment_status=eq.pending&or=(payment_checked_at.is.null,payment_checked_at.lt.${cutoff})`,
    { method: "PATCH", prefer: "return=representation", body: JSON.stringify({ payment_checked_at: new Date().toISOString() }) },
  );
  return Array.isArray(rows) && rows.length > 0;
}

/** Moves a *pending* order to its final state; a settled order is never overwritten. */
async function settle(
  env: Env,
  orderNumber: string,
  status: "paid" | "failed" | "cancelled" | "review",
  responseCode: string,
  provider: Provider = activeProvider(env),
  gateway: string = labelFor(env, provider),
): Promise<boolean> {
  const rows = await rest<unknown[]>(env, `orders?order_number=eq.${orderNumber}&payment_status=eq.pending&select=order_number`, {
    method: "PATCH",
    prefer: "return=representation",
    body: JSON.stringify({
      payment_status: status,
      payment_response_code: responseCode,
      payment_gateway: gateway,
      ...(status === "paid" ? { paid_at: new Date().toISOString() } : {}),
    }),
  });
  // true only when THIS call moved the order out of "pending" (a duplicate callback finds nothing to update).
  return Array.isArray(rows) && rows.length > 0;
}

/** The order with its customer and items, for the notification emails. */
export async function getOrderForEmail(env: Env, orderNumber: string): Promise<EmailOrder | null> {
  if (!/^LAS[0-9]{8}[0-9A-F]{10}$/.test(orderNumber)) return null;
  const select =
    "order_number,total_amount,payment_response_code,customer_notes," +
    "customers(full_name,email,phone,city,address),order_items(product_name,quantity,unit_price,subtotal)";
  const rows = await rest<EmailOrder[]>(env, `orders?order_number=eq.${orderNumber}&select=${select}&limit=1`);
  return rows?.[0] ?? null;
}

/** The order with what Aramex needs (customer, items, payment and shipping state). */
export async function getOrderForShipping(env: Env, orderNumber: string): Promise<ShippingOrder | null> {
  if (!/^LAS[0-9]{8}[0-9A-F]{10}$/.test(orderNumber)) return null;
  const select =
    "order_number,payment_status,payment_gateway,shipping_status,tracking_number,customer_notes," +
    "customers(full_name,email,phone,city,address),order_items(product_name,quantity)";
  const rows = await rest<ShippingOrder[]>(env, `orders?order_number=eq.${orderNumber}&select=${select}&limit=1`);
  return rows?.[0] ?? null;
}

/**
 * Claims the right to create the shipment for a PAID order that has no tracking number yet, by writing a unique marker
 * into tracking_number. Only one caller can win, so two clicks (or two admins) can never create two shipments.
 */
export async function claimShipment(env: Env, orderNumber: string, marker: string): Promise<boolean> {
  const rows = await rest<unknown[]>(
    env,
    `orders?order_number=eq.${orderNumber}&payment_status=eq.paid&tracking_number=eq.&select=order_number`,
    { method: "PATCH", prefer: "return=representation", body: JSON.stringify({ tracking_number: marker }) },
  );
  return Array.isArray(rows) && rows.length > 0;
}

/** Replaces the claim marker with the real tracking number and marks the order as packed. */
export async function finishShipment(env: Env, orderNumber: string, marker: string, awb: string): Promise<boolean> {
  const rows = await rest<unknown[]>(
    env,
    `orders?order_number=eq.${orderNumber}&tracking_number=eq.${encodeURIComponent(marker)}&select=order_number`,
    { method: "PATCH", prefer: "return=representation", body: JSON.stringify({ tracking_number: awb, shipping_status: "packed" }) },
  );
  return Array.isArray(rows) && rows.length > 0;
}

/** Gives the claim back after Aramex refused (or could not be reached), so the admin can fix the data and try again. */
export async function releaseShipment(env: Env, orderNumber: string, marker: string): Promise<void> {
  await rest(env, `orders?order_number=eq.${orderNumber}&tracking_number=eq.${encodeURIComponent(marker)}`, {
    method: "PATCH",
    body: JSON.stringify({ tracking_number: "" }),
  });
}

/**
 * Settles to "paid" or "review" and, only when this call really changed the order, sends the notification emails.
 * An email problem is logged and swallowed: it can never change or undo the payment outcome.
 */
async function settleAndNotify(
  env: Env,
  orderNumber: string,
  status: "paid" | "review",
  responseCode: string,
  waitUntil?: (promise: Promise<unknown>) => void,
  provider?: Provider,
  gateway?: string,
): Promise<void> {
  const changed = await settle(env, orderNumber, status, responseCode, provider, gateway);
  if (!changed) return;
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    console.log(`order email skipped order=${orderNumber} (email not configured)`);
    return;
  }
  const job = (async () => {
    try {
      const order = await getOrderForEmail(env, orderNumber);
      if (order) await notifyOrderSettled(env, order, status);
    } catch (err) {
      console.error(`order email failed order=${orderNumber}: ${err instanceof Error ? err.message : "error"}`);
    }
  })();
  if (waitUntil) waitUntil(job);
  else await job;
}

/** A gift-code order has nothing to pay: it is confirmed straight away, with the usual order emails. */
export async function confirmFreeOrder(env: Env, orderNumber: string, waitUntil?: (promise: Promise<unknown>) => void): Promise<void> {
  await settleAndNotify(env, orderNumber, "paid", "FREE_CODE", waitUntil, undefined, FREE_ORDER_GATEWAY);
}

/** The payment could not even be started (e.g. the gateway rejected the request). */
export async function failOrder(env: Env, orderNumber: string, code: string): Promise<void> {
  await settle(env, orderNumber, "failed", code);
}

type ReconcileOptions = { receiptVerified?: boolean; waitUntil?: (promise: Promise<unknown>) => void };

/** A payment the gateway confirmed: "paid", unless the same cart was already paid (flagged for a manual refund). */
async function confirmPaid(env: Env, order: StoredOrder, responseCode: string, opts: ReconcileOptions): Promise<"paid" | "review"> {
  const provider = providerOf(order);
  // Earlier pending orders for the same cart are checked first, so the earliest paid order always wins.
  if (order.checkout_fingerprint) {
    const recent = await findRecentOrders(env, order.checkout_fingerprint);
    for (const other of recent) {
      if (other.order_number === order.order_number) continue;
      let state = other.payment_status;
      if (state === "pending" && other.payment_reference && other.created_at < order.created_at) {
        state = await reconcileOrder(env, other); // only recurses into strictly earlier orders
      }
      if (state === "paid") {
        await settleAndNotify(env, order.order_number, "review", "DUPLICATE_PAYMENT", opts.waitUntil, provider);
        return "review";
      }
    }
  }
  await settleAndNotify(env, order.order_number, "paid", responseCode, opts.waitUntil, provider);
  return "paid";
}

/** Asks ClickPay what really happened. Anything not clearly decided is left pending or put in front of a person. */
async function reconcileClickPay(env: Env, order: StoredOrder, opts: ReconcileOptions): Promise<StoredOrder["payment_status"]> {
  const out = await queryClickPay(env, order.payment_reference);
  console.log(`clickpay query order=${order.order_number} status=${out.status} code=${out.responseCode}`);
  const sameTransaction = out.transactionId === order.payment_reference && out.orderId === order.order_number;
  if (!sameTransaction) return "pending"; // an error answer, or not about this order: decides nothing
  if (out.status === "A" || out.status === "H") {
    const matches = out.amount === formatAmount(order.total_amount) && out.currency === "SAR" && out.type === "sale";
    if (matches && out.status === "A") return confirmPaid(env, order, out.responseCode, opts);
    await settleAndNotify(env, order.order_number, "review", matches ? "HELD" : "MISMATCH", opts.waitUntil, "clickpay");
    return "review";
  }
  if (out.status === "D" || out.status === "E" || out.status === "X" || out.status === "V" || out.status === "C") {
    const status = out.status === "C" ? "cancelled" : "failed";
    await settle(env, order.order_number, status, out.responseCode, "clickpay");
    return status;
  }
  return "pending";
}

/**
 * Asks AlinmaPay (Inquiry, guide §5.2) what really happened and updates a pending order.
 * The decision is based only on this server-to-server answer — never on browser parameters.
 */
export async function reconcileOrder(
  env: Env,
  order: StoredOrder,
  // receiptVerified: the caller (the receipt-URL callback) has already verified the receipt's own signature
  // (guide §6) AND that its order, transaction, amount and response code match this order.
  opts: ReconcileOptions = {},
): Promise<StoredOrder["payment_status"]> {
  if (order.payment_status !== "pending" || !order.payment_reference) return order.payment_status;
  if (providerOf(order) === "clickpay") return reconcileClickPay(env, order, opts);

  const amount = formatAmount(order.total_amount);
  const out = await inquirePayment(env, { transactionId: order.payment_reference, orderId: order.order_number, amount });
  // Diagnostics only: the outcome the gateway reported (no keys, signatures or card data).
  console.log(`alinmapay inquiry order=${order.order_number} result=${out.result} code=${out.responseCode} description="${out.description}"`);

  if (out.result === "SUCCESS" && out.responseCode === "000") {
    // Authenticity: a valid signature (guide §6) is required, from one of two sources: the inquiry response's
    // own signature, or the receipt's signature already verified by the callback (the inquiry signature's formula
    // is not documented and did not validate against the real sandbox). No "log only" mode.
    // The log line holds only the order number, booleans and formula names — never a signature or key.
    console.log(
      `alinmapay signature check order=${order.order_number} valid=${out.signatureValid} receiptVerified=${Boolean(opts.receiptVerified)}` +
        (out.signatureHints.length ? ` otherFormulaMatched=[${out.signatureHints.join("; ")}]` : ""),
    );

    const matches =
      out.orderId === order.order_number &&
      out.terminalId === env.ALINMAPAY_TERMINAL_ID &&
      out.transactionId === order.payment_reference &&
      formatAmount(out.amount) === amount;
    if (!matches) {
      await settleAndNotify(env, order.order_number, "review", "MISMATCH", opts.waitUntil, "alinmapay");
      return "review";
    }
    if (out.signatureValid !== true && opts.receiptVerified !== true) {
      await settleAndNotify(env, order.order_number, "review", "BAD_SIGNATURE", opts.waitUntil, "alinmapay");
      return "review";
    }
    return confirmPaid(env, order, out.responseCode, opts);
  }
  if (out.result === "FAILURE") {
    // The gateway rejected our inquiry request / merchant setup (e.g. 619 country, 622 IP, 225 password), which says
    // nothing reliable about the payment itself, and the customer may well have been charged. Never settle it as
    // "failed" (that tells them "no charge" and cannot be undone): a person checks it against the dashboard.
    if (INQUIRY_REQUEST_ERROR_CODES.has(out.responseCode)) {
      console.log(`alinmapay inquiry rejected order=${order.order_number} code=${out.responseCode} -> review`);
      await settleAndNotify(env, order.order_number, "review", out.responseCode, opts.waitUntil, "alinmapay");
      return "review";
    }
    // 624 = "Transaction canceled by the user" (guide §14)
    const status = out.responseCode === "624" ? "cancelled" : "failed";
    await settle(env, order.order_number, status, out.responseCode, "alinmapay");
    return status;
  }
  return "pending"; // TIMEOUT / unknown / request in progress: keep waiting, never guess
}

