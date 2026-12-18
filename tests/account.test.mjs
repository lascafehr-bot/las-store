// Offline tests for sign-in and points (the database and WhatsApp are pretend).
// Run with:  npm run test:account
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const outdir = mkdtempSync(join(tmpdir(), "las-account-test-"));
await build({
  entryPoints: {
    account: join(root, "functions/_lib/account.ts"),
    request: join(root, "functions/api/account/request-code.ts"),
    verify: join(root, "functions/api/account/verify.ts"),
    me: join(root, "functions/api/account/me.ts"),
    create: join(root, "functions/api/payments/create.ts"),
    rewards: join(root, "lib/rewards.ts"),
  },
  bundle: true,
  splitting: true,
  platform: "node",
  format: "esm",
  outdir,
  logLevel: "error",
});
const load = (n) => import(pathToFileURL(join(outdir, `${n}.js`)).href);
const [acc, reqEp, verifyEp, meEp, createEp, rw] = await Promise.all(["account", "request", "verify", "me", "create", "rewards"].map(load));

const env = {
  SESSION_SECRET: "s".repeat(40), WHATSAPP_TOKEN: "tok", WHATSAPP_PHONE_ID: "123", WHATSAPP_TEMPLATE: "las_code",
  SITE_URL: "https://shop.example.test", SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
  ALINMAPAY_ENV: "sandbox", ALINMAPAY_MERCHANT_KEY: "ab".repeat(32), ALINMAPAY_TERMINAL_ID: "T", ALINMAPAY_TERMINAL_PASSWORD: "p",
};
const PHONE = "966554789837";

const realFetch = globalThis.fetch;
let calls = [];
let answers = {};
function pretend(map) {
  calls = [];
  answers = map;
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    const key = Object.keys(answers).find((k) => u.includes(k));
    calls.push({ url: u, body: init?.body ? JSON.parse(init.body) : null });
    if (!key) throw new Error(`unexpected call ${u}`);
    return new Response(JSON.stringify(answers[key]), { status: 200 });
  };
}
after(() => {
  globalThis.fetch = realFetch;
});

const post = (ep, path, body, cookie) =>
  ep.onRequestPost({ request: new Request(`${env.SITE_URL}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Origin: env.SITE_URL, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) }), env });
const cookieFor = async () => (await acc.sessionCookie(env, PHONE)).split(";")[0];

test("sign-in is off until every setting is there", async () => {
  assert.equal(acc.accountReady(env), true);
  for (const key of ["SESSION_SECRET", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID", "WHATSAPP_TEMPLATE"]) assert.equal(acc.accountReady({ ...env, [key]: "" }), false, key);
  const res = await meEp.onRequestGet({ request: new Request(`${env.SITE_URL}/api/account/me`), env: { ...env, WHATSAPP_TOKEN: "" } });
  assert.deepEqual(await res.json(), { enabled: false });
});

test("a code goes to WhatsApp, is stored only as a hash, and the reply never contains it", async () => {
  pretend({ store_otp_start: "ok", "graph.facebook.com": { messages: [{}] } });
  const res = await post(reqEp, "/api/account/request-code", { phone: "0554789837" });
  assert.deepEqual(await res.json(), { sent: true });
  const sent = calls[1].body;
  assert.equal(sent.to, PHONE);
  const code = sent.template.components[0].parameters[0].text;
  assert.match(code, /^\d{6}$/);
  assert.equal(calls[0].body.p_hash, await acc.codeHash(env, PHONE, code));
  assert.ok(!calls[0].body.p_hash.includes(code));
});

test("asking too often sends nothing", async () => {
  for (const [state, error] of [["wait", "wait"], ["limit", "too_many"]]) {
    pretend({ store_otp_start: state });
    const res = await post(reqEp, "/api/account/request-code", { phone: "0554789837" });
    assert.equal(res.status, 429);
    assert.deepEqual(await res.json(), { error });
    assert.equal(calls.length, 1);
  }
});

test("the right code signs in with a private cookie; a wrong one does not", async () => {
  pretend({ store_otp_check: false });
  const bad = await post(verifyEp, "/api/account/verify", { phone: "0554789837", code: "000000" });
  assert.equal(bad.status, 400);
  assert.equal(bad.headers.get("Set-Cookie"), null);
  pretend({ store_otp_check: true });
  const good = await post(verifyEp, "/api/account/verify", { phone: "0554789837", code: "123456" });
  assert.match(good.headers.get("Set-Cookie"), /^las_session=966554789837\..*HttpOnly; Secure; SameSite=Lax/);
});

test("a changed or expired cookie is not accepted", async () => {
  const cookie = await cookieFor();
  const from = (c, now) => acc.sessionPhone(env, new Request(env.SITE_URL, { headers: { Cookie: c } }), now);
  assert.equal(await from(cookie), PHONE);
  assert.equal(await from(cookie.replace("966554789837", "966500000000")), null);
  assert.equal(await from(cookie, Date.now() + 31 * 86_400_000), null);
});

test("rewards cost 7 points a riyal and each cup size is its own choice", () => {
  const options = rw.rewardOptions();
  const points = Object.fromEntries(options.map((o) => [o.key, o.points]));
  assert.deepEqual([points["las-straw"], points["las-glass-cup"], points["las-paper-cups:9oz"], points["las-paper-cups:12oz"], points["las-tea"]], [63, 77, 154, 154, 308]);
  assert.equal(points["uganda-rwenzori:250g"], 52 * 7);
  assert.equal(points["uganda-rwenzori:1kg"], 151 * 7);
  assert.equal(new Set(options.map((o) => o.key)).size, options.length, "every choice has its own key");
  assert.ok(!options.some((o) => ["las-box", "las-classic-box", "las-premium-box"].includes(o.slug)), "no build-your-own or hidden box");
});

const order = { items: [{ slug: "las-tea", quantity: 1 }], customer: { name: "T", phone: "0554789837" }, city: "الرياض", address: "حي", rewards: ["las-straw"] };

test("redeeming needs a signed-in customer with enough points, checked by the server", async () => {
  pretend({});
  const anon = await post(createEp, "/api/payments/create", order);
  assert.equal(anon.status, 401);
  pretend({ store_points_balance: 62 });
  const poor = await post(createEp, "/api/payments/create", order, await cookieFor());
  assert.deepEqual(await poor.json(), { error: "not_enough_points" });
  assert.equal(calls.length, 1, "no order was made");
  pretend({});
  const unknown = await post(createEp, "/api/payments/create", { ...order, rewards: ["las-box"] }, await cookieFor());
  assert.deepEqual(await unknown.json(), { error: "invalid_reward" });
});

test("if the points are gone at the last moment the order is stopped before any payment", async () => {
  pretend({ store_points_balance: 500, "orders?checkout_fingerprint": [], store_create_order: "id", store_redeem_points: false, "orders?order_number": [{}] });
  const res = await post(createEp, "/api/payments/create", order, await cookieFor());
  assert.deepEqual(await res.json(), { error: "not_enough_points" });
  const saved = calls.find((c) => c.url.includes("store_create_order")).body;
  assert.ok(saved.p_items.some((i) => i.unit_price === 0 && i.name.includes("مكافأة")));
  assert.equal(saved.p_total, 63, "the reward adds nothing to the total");
  assert.ok(!calls.some((c) => c.url.includes("alinmapay")), "nothing was sent to the payment gateway");
});

test("the database file keeps everything for the backend only", () => {
  const sql = readFileSync(join(root, "supabase/migrations/20261214_store_rewards.sql"), "utf8");
  for (const t of ["store_otp", "store_otp_sends", "store_redemptions", "store_point_adjustments"]) assert.ok(sql.includes(`alter table public.${t} enable row level security`), t);
  for (const f of ["store_points_balance(text)", "store_otp_start(text, text)", "store_otp_check(text, text)", "store_redeem_points(text, text, integer)"]) assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated`), f);
});
