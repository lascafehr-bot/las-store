// ClickPay sends two notices here: the customer's browser coming back (form POST, "return") and a server-to-server
// "callback" (JSON). Neither is trusted: each only makes the store ask ClickPay what really happened.
import { requireEnv, type Env, type PagesFunction } from "../../_lib/env";
import { claimInquiry, getOrder, providerOf, reconcileOrder } from "../../_lib/store";

const back = (request: Request, orderNumber?: string) =>
  Response.redirect(new URL(`/order/confirmation${orderNumber ? `?id=${encodeURIComponent(orderNumber)}` : ""}`, request.url).toString(), 303);

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  const fromServer = (request.headers.get("Content-Type") ?? "").includes("json");
  if (Number(request.headers.get("Content-Length") ?? 0) > 20_000) return new Response("Too large", { status: 413 });
  let orderNumber = "";
  try {
    if (fromServer) {
      const body = (await request.json()) as { cart_id?: unknown; cartId?: unknown };
      orderNumber = String(body?.cart_id ?? body?.cartId ?? "");
    } else {
      const form = await request.formData();
      orderNumber = String(form.get("cartId") ?? form.get("cart_id") ?? "");
    }
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  let known: string | undefined;
  try {
    requireEnv(env);
    const order = await getOrder(env, orderNumber);
    if (!order || providerOf(order) !== "clickpay") return fromServer ? new Response("Bad request", { status: 400 }) : back(request);
    known = order.order_number;
    // At most one query per order every few seconds, however often this address is called.
    if (order.payment_status === "pending" && (await claimInquiry(env, order.order_number, 3))) {
      await reconcileOrder(env, order, { waitUntil });
    }
  } catch (err) {
    console.error("payments/clickpay failed:", err instanceof Error ? err.message : err);
    // ClickPay may retry the callback; the customer still gets the confirmation page, which asks again.
    if (fromServer) return new Response("Temporarily unavailable", { status: 503 });
  }
  return fromServer ? new Response("OK") : back(request, known);
};

export const onRequestGet: PagesFunction<Env> = async ({ request }) => back(request);
