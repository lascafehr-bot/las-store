// Offline tests for the ClickPay flow. Run with:  npm run test:clickpay
// The real functions are bundled and driven against a fake orders table and a fake ClickPay. No network, no keys.
// The rule they protect: an order is `paid` only when ClickPay itself, asked by the server, says so for this order.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const outdir = mkdtempSync(join(tmpdir(), "las-clickpay-test-"));
await build({
  entryPoints: {
    notice: join(root, "functions/api/payments/clickpay.ts"),
    clickpay: join(root, "functions/_lib/clickpay.ts"),
    env: join(root, "functions/_lib/env.ts"),
  },
  bundle: true,
  platform: "node",
  format: "esm",
  outdir,
  logLevel: "error",
});
const load = (name) => import(pathToFileURL(join(outdir, `${name}.js`)).href);
const [notice, cp, envMod] = await Promise.all([load("notice"), load("clickpay"), load("env")]);

const env = {
  PAYMENT_GATEWAY: "clickpay",
  CLICKPAY_ENV: "sandbox",
  CLICKPAY_SERVER_KEY: "test-server-key",
  CLICKPAY_PROFILE_ID: "12345",
  SITE_URL: "http://localhost:8788",
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
};

const db = new Map();
let calls = [];
let gateway = () => {
  throw new Error("gateway not expected");
};
const realFetch = globalThis.fetch;
const real = { log: console.log, error: console.error };
before(() => {
  console.log = console.error = () => {};
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    if (u.hostname === "secure.clickpay.com.sa") {
      const call = { path: u.pathname, headers: init.headers, body: JSON.parse(init.body) };
      calls.push(call);
      return new Response(JSON.stringify(gateway(call)), { status: 200 });
    }
    const q = u.searchParams;
    const eq = (k) => (q.get(k)?.startsWith("eq.") ? q.get(k).slice(3) : undefined);
    let rows = [...db.values()];
    for (const k of ["order_number", "payment_status", "checkout_fingerprint"]) if (eq(k)) rows = rows.filter((r) => r[k] === eq(k));
    if (q.get("or")) {
      const lt = q.get("or").match(/payment_checked_at\.lt\.([^,)]+)/)?.[1];
      rows = rows.filter((r) => r.payment_checked_at == null || r.payment_checked_at < lt);
    }
    if (init.method === "PATCH") {
      rows.forEach((r) => Object.assign(r, JSON.parse(init.body)));
      return new Response(JSON.stringify(rows), { status: 200 });
    }
    return new Response(JSON.stringify(rows), { status: 200 });
  };
});
after(() => {
  globalThis.fetch = realFetch;
  Object.assign(console, real);
});
beforeEach(() => {
  db.clear();
  calls = [];
  gateway = () => {
    throw new Error("gateway not expected");
  };
});

let n = 0;
const mkOrder = (o = {}) => {
  n++;
  const order = {
    order_number: "LAS20261223" + (0xa00000 + n).toString(16).toUpperCase().padStart(10, "0"),
    total_amount: "74.00",
    payment_status: "pending",
    payment_reference: "TST" + (1000 + n),
    payment_gateway: "clickpay-sandbox",
    checkout_fingerprint: null,
    created_at: new Date().toISOString(),
    payment_checked_at: null,
    ...o,
  };
  db.set(order.order_number, order);
  return order;
};
const answer = (order, status, o = {}) => () => ({
  tran_ref: order.payment_reference,
  tran_type: "Sale",
  cart_id: order.order_number,
  cart_amount: "74.00",
  cart_currency: "SAR",
  payment_result: { response_status: status, response_code: "G1" },
  ...o,
});
const post = (body, type) =>
  notice.onRequestPost({
    env,
    request: new Request("http://localhost:8788/api/payments/clickpay", {
      method: "POST",
      headers: { "Content-Type": type },
      body,
    }),
  });
const callback = (order, extra = {}) => post(JSON.stringify({ cart_id: order.order_number, ...extra }), "application/json");
const comeBack = (order, extra = "") => post(`cartId=${order.order_number}${extra}`, "application/x-www-form-urlencoded");

describe("ClickPay notices", () => {
  test("approved by ClickPay -> paid, labelled as a test payment", async () => {
    const order = mkOrder();
    gateway = answer(order, "A");
    const res = await comeBack(order);
    assert.equal(res.status, 303);
    assert.equal(res.headers.get("Location"), `http://localhost:8788/order/confirmation?id=${order.order_number}`);
    assert.equal(order.payment_status, "paid");
    assert.equal(order.payment_gateway, "clickpay-sandbox");
    assert.deepEqual(calls[0].body, { profile_id: 12345, tran_ref: order.payment_reference });
    assert.equal(calls[0].headers.Authorization, "test-server-key");
  });
  test("a notice that claims success is not believed", async () => {
    const order = mkOrder();
    gateway = answer(order, "D");
    await comeBack(order, "&respStatus=A&tranRef=FAKE");
    assert.equal(order.payment_status, "failed");
  });
  test("cancelled -> cancelled, pending -> still pending, held -> review", async () => {
    for (const [code, status] of [["C", "cancelled"], ["P", "pending"], ["H", "review"], ["?", "pending"]]) {
      const order = mkOrder();
      gateway = answer(order, code);
      assert.equal((await callback(order)).status, 200);
      assert.equal(order.payment_status, status, code);
    }
  });
  test("approved for another amount, currency or kind -> review, never paid", async () => {
    for (const wrong of [{ cart_amount: "1.00" }, { cart_currency: "USD" }, { tran_type: "Auth" }]) {
      const order = mkOrder();
      gateway = answer(order, "A", wrong);
      await callback(order);
      assert.equal(order.payment_status, "review", JSON.stringify(wrong));
    }
  });
  test("an answer about another order, or an error answer, decides nothing", async () => {
    for (const reply of [{ cart_id: "LAS20261223FFFFFFFFFF" }, { tran_ref: "OTHER" }]) {
      const order = mkOrder();
      gateway = answer(order, "A", reply);
      await callback(order);
      assert.equal(order.payment_status, "pending");
    }
    const order = mkOrder();
    gateway = () => ({ code: 1, message: "Authentication failed" });
    await callback(order);
    assert.equal(order.payment_status, "pending");
  });
  test("the same cart paid twice -> the second goes to review", async () => {
    const fingerprint = "a".repeat(64);
    mkOrder({ payment_status: "paid", checkout_fingerprint: fingerprint });
    const second = mkOrder({ checkout_fingerprint: fingerprint });
    gateway = answer(second, "A");
    await callback(second);
    assert.equal(second.payment_status, "review");
  });
  test("an AlinmaPay order or an unknown order never reaches ClickPay", async () => {
    const order = mkOrder({ payment_gateway: "alinmapay" });
    assert.equal((await callback(order)).status, 400);
    assert.equal((await callback({ order_number: "LAS20261223FFFFFFFFFF" })).status, 400);
    assert.equal(calls.length, 0);
  });
  test("when ClickPay cannot be reached the callback asks for a retry", async () => {
    const order = mkOrder();
    gateway = () => {
      throw new Error("down");
    };
    assert.equal((await callback(order)).status, 503);
    assert.equal(order.payment_status, "pending");
  });
});

describe("ClickPay payment page", () => {
  const p = { orderId: "LAS1", amount: "74.00", name: "A", phone: "0500000000", city: "Riyadh", address: "x", siteOrigin: "https://shop.lascafe.sa" };
  test("sends the order and returns ClickPay's page", async () => {
    gateway = () => ({ tran_ref: "TST1", redirect_url: "https://secure.clickpay.com.sa/payment/page/abc" });
    const page = await cp.createClickPayPage(env, p);
    assert.equal(page.transactionId, "TST1");
    const { body, path } = calls[0];
    assert.equal(path, "/payment/request");
    assert.equal(body.cart_amount, 74);
    assert.equal(body.tran_type, "sale");
    assert.equal(body.callback, "https://shop.lascafe.sa/api/payments/clickpay");
  });
  test("refuses a page that is not ClickPay's", async () => {
    for (const redirect_url of ["https://evil.example/pay", "http://secure.clickpay.com.sa/x", "https://clickpay.com.sa.evil.example/x"]) {
      gateway = () => ({ tran_ref: "TST1", redirect_url });
      await assert.rejects(cp.createClickPayPage(env, p));
    }
  });
  test("settings: ClickPay does not need AlinmaPay's, and test keys stay off the real database", () => {
    envMod.requireEnv(env);
    assert.throws(() => envMod.requireEnv({ ...env, CLICKPAY_SERVER_KEY: "" }), /CLICKPAY_SERVER_KEY/);
    assert.throws(() => envMod.requireEnv({ ...env, SUPABASE_URL: "https://x.supabase.co" }), /sandbox/);
    assert.throws(() => envMod.requireEnv({ ...env, CLICKPAY_ENV: "live" }), /CLICKPAY_ENV/);
  });
});
