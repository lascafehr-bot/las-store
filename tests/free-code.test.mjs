// Gift codes: one free order each, up to SAR 300 of products. Offline: the database is faked.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const outdir = mkdtempSync(join(tmpdir(), "las-free-code-test-"));
await build({
  entryPoints: { create: join(root, "functions/api/payments/create.ts"), store: join(root, "functions/_lib/store.ts") },
  bundle: true,
  platform: "node",
  format: "esm",
  outdir,
  logLevel: "error",
});
const [ep, store] = await Promise.all(["create", "store"].map((n) => import(pathToFileURL(join(outdir, `${n}.js`)).href)));

const env = {
  ALINMAPAY_ENV: "sandbox",
  ALINMAPAY_MERCHANT_KEY: "a".repeat(64),
  ALINMAPAY_TERMINAL_ID: "TERTEST1",
  ALINMAPAY_TERMINAL_PASSWORD: "test-password",
  ALINMAPAY_PAY_REQUEST_URL: "https://pg.alinmapay.com.sa/SB_Transactions/v2/payments/pay-request",
  ALINMAPAY_MERCHANT_IP: "203.0.113.9",
  SITE_URL: "http://localhost:8788",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
  FREE_CODES: "GIFT-AAAA, GIFT-BBBB",
  FREE_CODES_UNTIL: "2099-01-01",
};

// A fake orders table with the one rule that matters here: order numbers are unique.
const orders = new Map();
const realFetch = globalThis.fetch;
beforeEach(() => orders.clear());
after(() => (globalThis.fetch = realFetch));
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url);
  assert.equal(u.host, "127.0.0.1:54321", "a gift-code order must never reach a payment gateway");
  const body = init.body ? JSON.parse(init.body) : undefined;
  const reply = (data, status = 200) => new Response(JSON.stringify(data), { status });
  if (u.pathname.endsWith("store_create_order")) {
    if (orders.has(body.p_order_number)) return reply({ code: "23505" }, 409);
    orders.set(body.p_order_number, {
      order_number: body.p_order_number,
      total_amount: body.p_total,
      payment_status: "pending",
      payment_reference: "",
      payment_gateway: body.p_gateway,
      checkout_fingerprint: body.p_fingerprint,
      created_at: new Date().toISOString(),
      items: body.p_items,
    });
    return reply("id");
  }
  const q = u.searchParams;
  const rows = [...orders.values()].filter((o) =>
    ["order_number", "payment_status", "checkout_fingerprint"].every((k) => !q.get(k) || `eq.${o[k]}` === q.get(k)),
  );
  if (init.method === "PATCH") rows.forEach((o) => Object.assign(o, body));
  return reply(rows);
};

const send = async (code, { phone = "0500000001", items = [{ slug: "las-tea", quantity: 1 }] } = {}, e = env) => {
  const res = await ep.onRequestPost({
    request: new Request(`${e.SITE_URL}/api/payments/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: e.SITE_URL },
      body: JSON.stringify({ items, customer: { name: "Test", phone }, city: "الرياض", address: "Test street", code }),
    }),
    env: e,
  });
  return { status: res.status, ...(await res.json()) };
};

test("a gift code makes the order free and paid, delivery included", async () => {
  const res = await send("gift-aaaa");
  assert.equal(res.status, 200);
  assert.equal(res.total, 0);
  assert.equal(res.redirect.url, `/order/confirmation?id=${res.orderNumber}`);
  const order = orders.get(res.orderNumber);
  assert.equal(order.payment_status, "paid");
  assert.equal(order.payment_gateway, "free-code");
  assert.ok(order.items.every((i) => i.unit_price === 0));
  assert.ok(order.items.some((i) => i.name.includes("GIFT-AAAA")));
});

test("each code works once, another code still works", async () => {
  await send("GIFT-AAAA");
  const again = await send("GIFT-AAAA", { phone: "0500000002" });
  assert.deepEqual([again.status, again.error], [400, "invalid_code"]);
  assert.equal(orders.size, 1);
  assert.equal((await send("GIFT-BBBB", { phone: "0500000002" })).status, 200);
});

test("an order that was saved but not confirmed can be finished by the same checkout only", async () => {
  const first = await send("GIFT-AAAA");
  orders.get(first.orderNumber).payment_status = "pending";
  assert.equal((await send("GIFT-AAAA", { phone: "0500000002" })).status, 400);
  assert.equal((await send("GIFT-AAAA")).status, 200);
  assert.equal(orders.get(first.orderNumber).payment_status, "paid");
});

test("the limit is SAR 300 of products, delivery not counted", () => {
  const priced = (unit) => ({ items: [{ name: "x", unit_price: unit, quantity: 1, slug: "x", options: "" }], total: unit });
  assert.equal(store.applyFreeCode(priced(300), "GIFT-AAAA", env).total, 0);
  assert.throws(() => store.applyFreeCode(priced(300.5), "GIFT-AAAA", env), /code_limit/);
});

test("a SAR 1 code costs one riyal, and only a payment that went through or is under way uses it", async () => {
  const e = { ...env, ONE_SAR_CODES: "ONE-CCCC" };
  const priced = { items: [{ name: "x", unit_price: 50, quantity: 1, slug: "x", options: "" }], total: 50 };
  assert.equal(store.applyOneSarCode(priced, "one-cccc", e).total, 1);
  assert.equal(store.applyOneSarCode(priced, "GIFT-AAAA", e), null);

  const first = await store.oneSarOrderNumber(e, "ONE-CCCC", "mine");
  const prior = { order_number: first, payment_status: "pending", payment_reference: "", checkout_fingerprint: "mine", created_at: new Date().toISOString() };
  orders.set(first, prior);
  await assert.rejects(store.oneSarOrderNumber(e, "ONE-CCCC", "other"), /invalid_code/); // someone is paying right now
  assert.notEqual(await store.oneSarOrderNumber(e, "ONE-CCCC", "mine"), first); // same customer tries again
  prior.payment_status = "failed";
  assert.notEqual(await store.oneSarOrderNumber(e, "ONE-CCCC", "other"), first);
  prior.payment_status = "paid";
  await assert.rejects(store.oneSarOrderNumber(e, "ONE-CCCC", "mine"), /invalid_code/);
});

test("expired, switched-off and unknown codes are refused", async () => {
  for (const e of [{ ...env, FREE_CODES_UNTIL: "2000-01-01" }, { ...env, FREE_CODES: "" }]) {
    assert.equal((await send("GIFT-AAAA", {}, e)).error, "invalid_code");
  }
  assert.equal((await send("GIFT-ZZZZ")).error, "invalid_code");
  assert.equal(orders.size, 0);
});
