// POST /api/payments/create — validates the cart, saves a pending order, starts the payment (AlinmaPay or ClickPay).
import { initiatePayment, formatAmount } from "../../_lib/alinmapay";
import { createClickPayPage } from "../../_lib/clickpay";
import { requireEnv, type Env, type PagesFunction } from "../../_lib/env";
import { billingCity } from "../../../lib/cities";
import { buildNotes, citiesAllowedFor, cityIsAllowed, isSaudiPoint, normalizeShortCode } from "../../../lib/delivery";
import { saudiMobile } from "../../../lib/phone";
import { rewardOptions, type Reward } from "../../../lib/rewards";
import { pointsBalance, redeemPoints, sessionPhone } from "../../_lib/account";
import {
  HttpError,
  activeProvider,
  applyFreeCode,
  applyOneSarCode,
  oneSarOrderNumber,
  applyTestCode,
  confirmFreeOrder,
  FREE_ORDER_GATEWAY,
  freeOrderNumber,
  getOrder,
  checkoutFingerprint,
  createOrder,
  failOrder,
  findRecentOrders,
  newOrderNumber,
  priceItems,
  reconcileOrder,
  setPaymentReference,
  type ClientItem,
} from "../../_lib/store";

// Guide §4.1 leg 2: "merchant should do the form post to target URL with payment id".
// If the sandbox rejects POST on the hosted page, change this single value to "GET".
const HOSTED_PAGE_METHOD: "POST" | "GET" = "POST";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  try {
    requireEnv(env);

    // Same-origin only: this endpoint creates orders.
    const origin = request.headers.get("Origin");
    if (origin && origin !== new URL(env.SITE_URL).origin) return json({ error: "forbidden" }, 403);
    if (Number(request.headers.get("Content-Length") ?? 0) > 20_000) return json({ error: "too_large" }, 413);

    const body = (await request.json()) as {
      items: ClientItem[];
      customer: { name: string; phone: string; email?: string };
      city: string;
      address: string;
      notes?: string;
      shortCode?: string;
      location?: { lat: number; lng: number };
      code?: string;
      rewards?: unknown;
    };

    const name = clean(body.customer?.name, 100);
    const phone = clean(body.customer?.phone, 20);
    const email = clean(body.customer?.email, 50);
    const city = clean(body.city, 30);
    const address = clean(body.address, 150);
    if (!name || !phone || !city || !address) throw new HttpError(400, "invalid_details");
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "invalid_details");
    // The Aramex courier must be able to call the customer.
    if (!saudiMobile(phone)) throw new HttpError(400, "invalid_phone");
    // Optional extras that help the courier. A wrong short code is refused; a doubtful location is simply not kept.
    const rawCode = clean(body.shortCode, 20);
    const shortCode = rawCode ? normalizeShortCode(rawCode) : null;
    if (rawCode && !shortCode) throw new HttpError(400, "invalid_short_code");
    const point = isSaudiPoint(body.location) ? body.location : null;

    const priced = priceItems(body.items);
    const free = applyFreeCode(priced, clean(body.code, 40), env);
    const oneSar = free ? null : applyOneSarCode(priced, clean(body.code, 40), env);
    const { items, total } = free ?? oneSar ?? applyTestCode(priced, clean(body.code, 40), env);

    // Free products bought with points: only for the signed-in number, only along with a paid order.
    const wanted = Array.isArray(body.rewards) ? body.rewards.slice(0, 10).map((k) => clean(k, 60)) : [];
    let account: string | null = null;
    let chosen: Reward[] = [];
    let points = 0;
    if (wanted.length) {
      account = await sessionPhone(env, request);
      if (!account) throw new HttpError(401, "sign_in_again");
      const options = rewardOptions();
      chosen = wanted.map((key) => options.find((o) => o.key === key)).filter((o): o is Reward => Boolean(o));
      if (chosen.length !== wanted.length || new Set(wanted).size !== wanted.length || clean(body.code, 40)) throw new HttpError(400, "invalid_reward");
      points = chosen.reduce((sum, o) => sum + o.points, 0);
      if ((await pointsBalance(env, account)) < points) throw new HttpError(400, "not_enough_points");
      for (const o of chosen) items.push({ name: `${o.name} (مكافأة بالنقاط)`, unit_price: 0, quantity: 1, slug: o.slug, options: o.option ?? "" });
    }

    // A product with a delivery area (e.g. frozen goods) only goes to its cities, bought or free.
    if (!cityIsAllowed(city, citiesAllowedFor(items.map((i) => i.slug)))) throw new HttpError(400, "city_not_allowed");

    // Duplicate-payment guard: if this exact cart (same phone) was already paid, do not start another payment.
    const fingerprint = await checkoutFingerprint(phone, items, total);
    for (const prior of await findRecentOrders(env, fingerprint)) {
      const state = prior.payment_status === "pending" && prior.payment_reference ? await reconcileOrder(env, prior) : prior.payment_status;
      if (state === "paid") return json({ error: "already_paid", orderNumber: prior.order_number }, 409);
    }

    const details = { name, email, phone, city, address, notes: buildNotes(clean(body.notes, 500), shortCode, point), total, items, fingerprint };

    if (free) {
      const orderNumber = await freeOrderNumber(free.code);
      try {
        await createOrder(env, { ...details, orderNumber, gateway: FREE_ORDER_GATEWAY });
      } catch (err) {
        const used = await getOrder(env, orderNumber);
        if (!used) throw err;
        // Only the same checkout may finish its own order (e.g. the confirmation failed the first time).
        if (used.payment_status !== "pending" || used.checkout_fingerprint !== fingerprint) throw new HttpError(400, "invalid_code");
      }
      await confirmFreeOrder(env, orderNumber, waitUntil);
      return json({ orderNumber, total, redirect: { method: "GET", url: `/order/confirmation?id=${orderNumber}` } });
    }

    const orderNumber = oneSar ? await oneSarOrderNumber(env, oneSar.code, fingerprint) : newOrderNumber();
    await createOrder(env, { ...details, orderNumber });

    // Taken before paying, so two orders cannot spend the same points; an order that fails gives them back.
    if (account && (await redeemPoints(env, account, orderNumber, points)) !== true) {
      await failOrder(env, orderNumber, "NO_POINTS").catch(() => undefined);
      throw new HttpError(400, "not_enough_points");
    }

    let payment;
    try {
      payment = await startPayment(env, { orderNumber, total, name, email, phone, city: billingCity(city), address });
    } catch (err) {
      await failOrder(env, orderNumber, "INIT_FAILED").catch(() => undefined); // do not leave a stray pending order
      throw err;
    }

    await setPaymentReference(env, orderNumber, payment.transactionId);

    return json({ orderNumber, total, redirect: payment.redirect });
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error("payments/create failed:", err instanceof Error ? err.message : err);
    return json({ error: "payment_unavailable" }, 502);
  }
};

async function startPayment(
  env: Env,
  o: { orderNumber: string; total: number; name: string; email: string; phone: string; city: string; address: string },
): Promise<{ transactionId: string; redirect: { method: "POST" | "GET"; url: string } }> {
  if (activeProvider(env) === "clickpay") {
    const page = await createClickPayPage(env, {
      orderId: o.orderNumber,
      amount: formatAmount(o.total),
      name: o.name,
      email: o.email || undefined,
      phone: o.phone.replace(/[^0-9+]/g, "").slice(0, 15),
      city: o.city,
      address: o.address,
      siteOrigin: new URL(env.SITE_URL).origin,
    });
    return { transactionId: page.transactionId, redirect: { method: "GET", url: page.redirectUrl } };
  }
  const payment = await initiatePaymentFor(env, o);
  return { transactionId: payment.transactionId, redirect: { method: HOSTED_PAGE_METHOD, url: `${payment.linkUrl}${payment.transactionId}` } };
}

async function initiatePaymentFor(
  env: Env,
  o: { orderNumber: string; total: number; email: string; phone: string; city: string; address: string },
) {
  const payment = await initiatePayment(env, {
    orderId: o.orderNumber,
    amount: formatAmount(o.total),
    description: `LAS Store order ${o.orderNumber}`,
    email: o.email || undefined,
    mobile: o.phone.replace(/[^0-9]/g, "").slice(0, 12) || undefined,
    street: o.address,
    city: o.city,
    receiptUrl: `${new URL(env.SITE_URL).origin}/api/payments/callback`,
  });

  // Only ever send the customer to AlinmaPay's own https hosted page.
  const url = new URL(payment.linkUrl);
  if (url.protocol !== "https:" || !(url.hostname === "alinmapay.com.sa" || url.hostname.endsWith(".alinmapay.com.sa"))) {
    throw new Error("Unexpected hosted payment page URL");
  }
  return payment;
}
