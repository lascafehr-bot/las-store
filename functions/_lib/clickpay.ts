// ClickPay hosted payment page (support.clickpay.com.sa, "Transactions API").
//  POST {domain}/payment/request  -> tran_ref + redirect_url (the hosted page)
//  POST {domain}/payment/query    -> the authoritative result of one transaction
// Both are authenticated with the profile's Server Key. ClickPay's return/callback notices are only treated as a
// reminder to run the query: nothing they say is ever trusted, so no payment depends on their signature.
import type { Env } from "./env";

export const CLICKPAY_URL = "https://secure.clickpay.com.sa";

const base = (env: Env) => (env.CLICKPAY_BASE_URL || CLICKPAY_URL).replace(/\/+$/, "");

export function isClickPayHost(hostname: string): boolean {
  return hostname === "clickpay.com.sa" || hostname.endsWith(".clickpay.com.sa");
}

async function post(env: Env, path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!env.CLICKPAY_SERVER_KEY || !env.CLICKPAY_PROFILE_ID) throw new Error("ClickPay is not configured");
  if (!isClickPayHost(new URL(base(env)).hostname)) throw new Error("CLICKPAY_BASE_URL is not a ClickPay address");
  const res = await fetch(`${base(env)}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: env.CLICKPAY_SERVER_KEY },
    body: JSON.stringify({ profile_id: Number(env.CLICKPAY_PROFILE_ID), ...body }),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`ClickPay returned a non-JSON response (HTTP ${res.status})`);
  }
}

export async function createClickPayPage(
  env: Env,
  p: { orderId: string; amount: string; name: string; email?: string; phone: string; city: string; address: string; siteOrigin: string },
): Promise<{ transactionId: string; redirectUrl: string }> {
  const notice = `${p.siteOrigin}/api/payments/clickpay`;
  const res = await post(env, "/payment/request", {
    tran_type: "sale",
    tran_class: "ecom",
    cart_id: p.orderId,
    cart_description: `LAS Store order ${p.orderId}`,
    cart_currency: "SAR",
    cart_amount: Number(p.amount),
    paypage_lang: "ar",
    hide_shipping: true,
    customer_details: {
      name: p.name,
      ...(p.email ? { email: p.email } : {}),
      phone: p.phone,
      street1: p.address,
      city: p.city,
      country: "SA",
    },
    return: notice,
    callback: notice,
  });
  const transactionId = typeof res.tran_ref === "string" ? res.tran_ref : "";
  const redirectUrl = typeof res.redirect_url === "string" ? res.redirect_url : "";
  if (!transactionId || !redirectUrl) {
    throw new Error(`ClickPay rejected the payment request (${res.code ?? "no code"}: ${res.message ?? "unknown"})`);
  }
  // Only ever send the customer to ClickPay's own https page.
  const url = new URL(redirectUrl);
  if (url.protocol !== "https:" || !isClickPayHost(url.hostname)) throw new Error("Unexpected hosted payment page URL");
  return { transactionId, redirectUrl };
}

export type ClickPayResult = {
  /** A authorised, D declined, E error, X expired, V voided, C cancelled, H held, P pending, "" unknown */
  status: string;
  responseCode: string;
  orderId: string;
  transactionId: string;
  amount: string;
  currency: string;
  type: string;
};

export async function queryClickPay(env: Env, transactionId: string): Promise<ClickPayResult> {
  const res = await post(env, "/payment/query", { tran_ref: transactionId });
  const result = (res.payment_result ?? {}) as { response_status?: unknown; response_code?: unknown };
  const amount = Number(res.cart_amount);
  return {
    status: String(result.response_status ?? "").toUpperCase(),
    responseCode: String(result.response_code ?? ""),
    orderId: String(res.cart_id ?? ""),
    transactionId: String(res.tran_ref ?? ""),
    amount: Number.isFinite(amount) ? amount.toFixed(2) : "",
    currency: String(res.cart_currency ?? "").toUpperCase(),
    type: String(res.tran_type ?? "").toLowerCase(),
  };
}
