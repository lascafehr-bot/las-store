// Offline tests for the product catalog: photos, prices, boxes, brew recipes and the boxes' shipping weight.
// Run with:  npm run test:catalog
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const outdir = mkdtempSync(join(tmpdir(), "las-catalog-test-"));
await build({
  entryPoints: {
    products: join(root, "lib/products.ts"),
    recipes: join(root, "lib/recipes.ts"),
    store: join(root, "functions/_lib/store.ts"),
    aramex: join(root, "functions/_lib/aramex.ts"),
    delivery: join(root, "lib/delivery.ts"),
    config: join(root, "lib/config.ts"),
    email: join(root, "functions/_lib/email.ts"),
    policies: join(root, "lib/policies.ts"),
    create: join(root, "functions/api/payments/create.ts"),
  },
  bundle: true,
  splitting: true,
  platform: "node",
  format: "esm",
  outdir,
  logLevel: "error",
});
const load = (n) => import(pathToFileURL(join(outdir, `${n}.js`)).href);
const [p, rec, store, ax, dl, cfg, mail, pol, createEp] = await Promise.all([load("products"), load("recipes"), load("store"), load("aramex"), load("delivery"), load("config"), load("email"), load("policies"), load("create")]);

const bySlug = (slug) => p.getProductBySlug(slug);

test("every photo a product points to exists in the public folder", () => {
  const missing = [];
  for (const prod of p.PRODUCTS) {
    const paths = [prod.image, ...(prod.images ?? []), ...(prod.colors ?? []).flatMap((c) => c.images ?? []), ...(prod.weights ?? []).flatMap((w) => w.images ?? [])];
    for (const path of paths.filter(Boolean)) if (!existsSync(join(root, "public", path))) missing.push(`${prod.slug}: ${path}`);
  }
  assert.deepEqual(missing, []);
});

test("coffee prices and weights are the ones set on 2026-11-29; three coffees no longer sell 1 kg", () => {
  const expected = {
    "uganda-rwenzori": [["250g", 52], ["1kg", 151]],
    "salvador-la-majada": [["250g", 63], ["1kg", 178]],
    "hambela-natural": [["250g", 68], ["1kg", 202]],
    "monte-natural": [["250g", 70], ["1kg", 208]],
    "colombia-melo-yelo": [["125g", 61]],
    "yemeni-premium": [["125g", 67]],
    "colombia-strawberry": [["125g", 70]],
  };
  for (const [slug, ws] of Object.entries(expected)) assert.deepEqual(bySlug(slug).weights.map((w) => [w.id, w.price]), ws, slug);
});

test("the gallery photos are the new ones, in the order chosen", () => {
  for (const slug of ["uganda-rwenzori", "salvador-la-majada", "monte-natural", "hambela-natural"]) {
    assert.deepEqual(bySlug(slug).images, [1, 2, 3].map((n) => `/products/${slug}/q-${n}.webp`), slug);
    assert.equal(bySlug(slug).image, `/products/${slug}/q-1.webp`, "the card shows the first photo");
  }
  for (const slug of ["yemeni-premium", "colombia-strawberry", "colombia-melo-yelo"]) {
    assert.deepEqual(bySlug(slug).images, [1, 2].map((n) => `/products/${slug}/e-${n}.webp`), slug);
    assert.equal(bySlug(slug).image, `/products/${slug}/e-1.webp`, slug);
  }
  const mug = bySlug("las-mug");
  assert.deepEqual(mug.colors.find((c) => c.id === "grey").images.map((x) => x.split("/").pop()), ["g-2-front.webp", "g-1-side.webp", "g-3-car.webp", "g-4-gym.webp"]);
  assert.deepEqual(mug.colors.find((c) => c.id === "pink").images.map((x) => x.split("/").pop()), ["b-2-front.webp", "b-1-side.webp", "b-3-table.webp", "b-4-hand.webp"]);
});

test("the 125 g coffees use the premium recipe, the 250 g coffees the classic one", () => {
  for (const s of ["yemeni-premium", "colombia-strawberry", "colombia-melo-yelo"]) assert.equal(bySlug(s).brewStyle, "premium", s);
  for (const s of ["uganda-rwenzori", "hambela-natural", "monte-natural"]) assert.equal(bySlug(s).brewStyle, "classic", s);
  assert.equal(bySlug("salvador-la-majada").brewStyle, undefined, "Salvador is espresso only: no V60 recipe");
});

test("recipes: water temperature, hot and iced pours, in both languages", () => {
  const hot = rec.recipeView("premium", "hot", "en");
  assert.ok(hot.rows.some((r) => r.value === "88°C"));
  assert.ok(hot.rows.some((r) => r.value === "230 ml (8 oz)"));
  assert.equal(hot.steps.length, 5);
  assert.equal(hot.steps[0], "1st pour: up to 40 g, then wait 30 seconds");
  assert.equal(hot.steps[4], "5th pour: up to 280 g");

  const cold = rec.recipeView("classic", "cold", "ar");
  assert.ok(cold.rows.some((r) => r.value === "91°C"));
  assert.ok(cold.rows.some((r) => r.label === "وزن الثلج" && r.value === "140 جرام"));
  assert.equal(cold.steps.length, 4);
  assert.equal(cold.steps[3], "الصبة الرابعة: حتى 150 جرام");
  assert.ok(cold.rows.some((r) => r.value.includes("300 مل")));
});

test("the two boxes: prices before and after the discount, in the bundles section, with their contents", () => {
  const classic = bySlug("las-classic-box");
  const premium = bySlug("las-premium-box");
  assert.deepEqual([classic.price, classic.oldPrice, classic.category], [159, 248, "bundles"]);
  assert.deepEqual([premium.price, premium.oldPrice, premium.category], [176, 256, "bundles"]);
  for (const b of [classic, premium]) {
    assert.equal(b.specs.length, b.specsEn.length);
    assert.ok(b.specs.some((x) => x.includes("براوني")) && b.specsEn.some((x) => x.includes("brownie")));
    assert.ok(b.description.includes("شامل الضريبة والتوصيل") && b.descriptionEn.includes("includes VAT and delivery"));
    assert.ok(!/100/.test(b.description + b.descriptionEn.replace(/100%/g, "")), "the first-100 offer is postponed: no wording about it yet");
  }
  assert.ok(p.getProductsByCategory("bundles").some((x) => x.slug === "las-classic-box"));
});

test("the server charges the real box prices whatever the browser says", () => {
  assert.equal(store.priceItems([{ slug: "las-classic-box", quantity: 1, price: 1 }]).total, 159);
  assert.equal(store.priceItems([{ slug: "las-premium-box", quantity: 2 }]).total, 352);
  assert.equal(store.priceItems([{ slug: "las-classic-box", quantity: 1 }, { slug: "las-premium-box", quantity: 1 }]).total, 335);
});

test("Aramex weighs a box as a whole box, and coffee weights are unchanged", () => {
  const env = {};
  assert.equal(ax.estimateWeightKg(env, [{ product_name: "LAS Classic Box", quantity: 1 }]), 1.65);
  assert.equal(ax.estimateWeightKg(env, [{ product_name: "LAS Premium Box", quantity: 2 }]), 3.15);
  assert.equal(ax.estimateWeightKg(env, [{ product_name: "أوغندا - روينزوري - مجفف (250غم)", quantity: 1 }]), 0.4);
});

test("delivery is free from SAR 100 (100 itself is free); below that the fee is SAR 19", () => {
  const fee = (price) => dl.deliveryFee([{ name: "شاي لاس", price, quantity: 1 }]);
  assert.equal(dl.deliveryFee([]), 0, "nothing to deliver");
  assert.equal(fee(1), 19);
  assert.equal(fee(93), 19);
  assert.equal(fee(99.99), 19);
  assert.equal(fee(100), 0);
  assert.equal(fee(100.01), 0);
  assert.equal(fee(335), 0);
});

test("the server adds the fee to the total and keeps it as its own order line", () => {
  const small = store.priceItems([{ slug: "hambela-natural", weight: "250غم", quantity: 1 }]);
  assert.equal(small.total, 87);
  assert.equal(small.items.length, 2);
  assert.deepEqual([small.items[1].name, small.items[1].unit_price, small.items[1].quantity], [dl.DELIVERY_FEE_NAME, 19, 1]);
  const lineSum = small.items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  assert.equal(lineSum, small.total, "the order lines add up to the amount charged");

  const big = store.priceItems([{ slug: "hambela-natural", weight: "250غم", quantity: 1 }, { slug: "uganda-rwenzori", weight: "250غم", quantity: 1 }]);
  assert.equal(big.total, 120);
  assert.equal(big.items.length, 2, "no fee line when delivery is free");
  assert.equal(store.priceItems([{ slug: "las-classic-box", quantity: 1 }]).total, 159);
  // a mug (29) alone pays the fee, whatever the browser claims
  assert.equal(store.priceItems([{ slug: "las-mug", quantity: 1, price: 1, color: "رمادي" }]).total, 48);
});

test("the fee line is money, not a parcel: it adds nothing to the Aramex weight", () => {
  const coffee = { product_name: "أوغندا - روينزوري - مجفف (250غم)", quantity: 1 };
  const fee = { product_name: dl.DELIVERY_FEE_NAME, quantity: 1 };
  assert.equal(ax.estimateWeightKg({}, [coffee, fee]), ax.estimateWeightKg({}, [coffee]));
});

test("contact details: the new number and email everywhere the store uses them", () => {
  assert.equal(cfg.STORE_CONFIG.email, "lascafestore@gmail.com");
  assert.equal(cfg.STORE_CONFIG.phone, "+966566586179");
  assert.equal(cfg.STORE_CONFIG.phoneDisplay, "+966 56 658 6179");
  assert.equal(cfg.STORE_CONFIG.whatsapp, "966566586179");
  assert.equal(cfg.STORE_CONFIG.storeWhatsapp, "966566586179");
  assert.ok(cfg.buildWhatsAppUrl("x").startsWith("https://wa.me/966566586179"));
});

test("the receipt says Aramex delivers, shows the fee line, and replies go to the new email", () => {
  const order = {
    order_number: "LAS20261203AAAAAAAAAA", total_amount: 87, payment_response_code: "", customer_notes: "",
    customers: { full_name: "Test", email: "c@example.test", phone: "0554789837", city: "Jeddah", address: "x" },
    order_items: [{ product_name: "Hambela (250g)", quantity: 1, unit_price: 68, subtotal: 68 }, { product_name: dl.DELIVERY_FEE_NAME, quantity: 1, unit_price: 19, subtotal: 19 }],
  };
  const msg = mail.buildCustomerEmail(order, "c@example.test");
  assert.ok(msg.html.includes("أرامكس") && msg.html.includes("Aramex"));
  assert.ok(msg.html.includes("رسوم التوصيل") && msg.text.includes("Aramex"));
  assert.equal(msg.replyTo, "lascafestore@gmail.com");
});

test("the shipping policy says Aramex and the SAR 100 / SAR 19 rule, in both languages", () => {
  const ar = pol.getPolicyItems("shipping", "ar").join(" ");
  const en = pol.getPolicyItems("shipping", "en").join(" ");
  assert.ok(ar.includes("أرامكس") && ar.includes("100") && ar.includes("19"));
  assert.ok(en.includes("Aramex") && en.includes("100") && en.includes("19"));
  assert.ok(!/مجاني لجميع الطلبات|free on all orders/i.test(ar + en), "the old 'free for everyone' line is gone");
});

test("bean names use the nationality: أثيوبي، كولومبي، أوغندي، سلڤادوري، يمني", () => {
  const names = Object.fromEntries(["hambela-natural", "salvador-la-majada", "monte-natural", "yemeni-premium", "colombia-strawberry", "colombia-melo-yelo", "uganda-rwenzori"].map((s) => [s, bySlug(s).name]));
  assert.equal(names["hambela-natural"], "أثيوبي - همبيلا - مجفف");
  assert.equal(names["salvador-la-majada"], "سلڤادوري - لاماجادا - مغسول");
  assert.equal(names["monte-natural"], "كولومبي - مونتي - مجفف");
  assert.equal(names["yemeni-premium"], "يمني - مجفف لاهوائي");
  assert.equal(names["colombia-strawberry"], "كولومبي - كاستيلينا - إنفيوجن");
  assert.equal(names["colombia-melo-yelo"], "كولومبي - ميلو يلو - إنفيوجن");
  assert.equal(names["uganda-rwenzori"], "أوغندي - روينزوري - مجفف");
  for (const n of Object.values(names)) assert.ok(!/^(أثيوبيا|سلڤادور|كولومبيا|اليمن|أوغندا) /.test(n), n);
});

test("brewing methods: Ugandan and Ethiopian take espresso and V60, Salvador espresso only", () => {
  const brew = (s) => bySlug(s).coffeeProfile.brew;
  assert.equal(brew("uganda-rwenzori").ar, "مناسب للـ V60 والإسبريسو");
  assert.equal(brew("hambela-natural").ar, "مناسب للـ V60 والإسبريسو");
  assert.equal(brew("hambela-natural").en, "Suitable for V60 and espresso");
  assert.equal(brew("salvador-la-majada").ar, "إسبريسو");
  assert.ok(bySlug("las-classic-box").specs.some((x) => x.includes("إثيوبي") && x.includes("الإسبريسو")));
  assert.ok(bySlug("las-classic-box").specsEn.some((x) => x.includes("Ethiopian") && x.includes("espresso")));
});

test("the mug has a carry handle, in both languages", () => {
  const mug = bySlug("las-mug");
  assert.ok(mug.specs.some((x) => x.includes("مقبض")));
  assert.ok(mug.specsEn.some((x) => x.includes("carry handle")));
  assert.equal(mug.specs.length, mug.specsEn.length);
});

test("the discount is worked out from the price before and after", () => {
  assert.equal(p.discountPercent(bySlug("las-classic-box")), 36);
  assert.equal(p.discountPercent(bySlug("las-premium-box")), 31);
  assert.equal(p.discountPercent(bySlug("uganda-rwenzori")), 0, "no earlier price, no badge");
  assert.equal(p.discountPercent({ price: 100, oldPrice: 100 }), 0);
  assert.equal(p.discountPercent({ price: 70, oldPrice: 100 }), 30);
});

test("the ready-made boxes show the recipe of their coffees (classic 91, premium 88)", () => {
  assert.deepEqual(bySlug("las-classic-box").brewStyles, ["classic"]);
  assert.deepEqual(bySlug("las-premium-box").brewStyles, ["premium"]);
});

test("LAS Box: open at 119 (was 160, 26% off), listed in the boxes, with its coffees to choose from", () => {
  const box = bySlug("las-box");
  assert.deepEqual([box.price, box.oldPrice, box.category, box.hidden ?? false], [119, 160, "bundles", false]);
  assert.equal(p.discountPercent(box), 26);
  assert.ok(p.getProductsByCategory("bundles").some((x) => x.slug === "las-box"));
  assert.deepEqual(box.images, ["/products/las-box/box-3.webp", "/products/las-box/contents-2.webp"]);
  assert.deepEqual(box.bundle.quarter.map((x) => bySlug(x)?.weights?.[0]?.id), ["250g", "250g", "250g", "250g"]);
  assert.deepEqual(box.bundle.eighth.map((x) => bySlug(x)?.weights?.[0]?.id), ["125g", "125g", "125g"]);
  assert.equal(box.specs.length, box.specsEn.length);
});

test("LAS Box: the server accepts only an allowed 250 g and 125 g coffee, and writes both on the order line", () => {
  const ok = store.priceItems([{ slug: "las-box", quantity: 2, price: 1, picks: { quarter: "uganda-rwenzori", eighth: "yemeni-premium" } }]);
  assert.equal(ok.total, 238, "the server's price, and free delivery above 100");
  assert.equal(ok.items[0].options, "ربع: أوغندي - روينزوري - مجفف · ثمن: يمني - مجفف لاهوائي");
  const bad = (picks) => assert.throws(() => store.priceItems([{ slug: "las-box", quantity: 1, picks }]), /invalid_cart/);
  bad(undefined);
  bad({});
  bad({ quarter: "uganda-rwenzori" });
  bad({ quarter: "yemeni-premium", eighth: "colombia-melo-yelo" }); // a 125 g coffee in the 250 g place
  bad({ quarter: "uganda-rwenzori", eighth: "hambela-natural" }); // a 250 g coffee in the 125 g place
  bad({ quarter: "las-mug", eighth: "yemeni-premium" }); // not a coffee of the box
  bad({ quarter: { x: 1 }, eighth: 5 });
});

test("granola is 27 SAR", () => {
  assert.equal(bySlug("las-granola").price, 27);
  assert.equal(store.priceItems([{ slug: "las-granola", quantity: 1 }]).total, 27 + 19);
});

test("the new products are on sale: glass cup, 12 paper cups, 12 specialty tea bags, frozen cookies", () => {
  const listed = p.getProductsByCategory("merch").map((x) => x.slug);
  for (const [slug, price] of [["las-glass-cup", 11], ["las-tea", 44], ["las-straw", 9]]) {
    assert.ok(listed.includes(slug), slug);
    assert.equal(store.priceItems([{ slug, quantity: 1 }]).total, price + 19, slug);
  }
  const cupSpecs = bySlug("las-paper-cups");
  assert.equal(cupSpecs.specs.length, cupSpecs.specsEn.length);
  assert.ok(cupSpecs.specs[0].includes("20") && cupSpecs.specs.some((x) => x.includes("دبل وول")));
  assert.deepEqual(bySlug("las-tea").specsEn, ["12 specialty tea bags."]);
  const cookies = bySlug("las-frozen-cookies");
  assert.equal(cookies.price, 60);
  assert.deepEqual(cookies.deliveryCities, ["جدة", "الرياض"]);
  assert.deepEqual(dl.citiesAllowedFor(["las-frozen-cookies", "uganda-rwenzori"]), ["جدة", "الرياض"]);
  assert.equal(cookies.specs.length, cookies.specsEn.length);
  assert.ok(bySlug("las-box").specs.includes("كوكيز ميني.") && bySlug("las-box").specsEn.includes("Mini cookies."));
});

test("frozen cookies are delivered by LAS; everything else stays with Aramex", () => {
  const cookies = "كوكيز لاس المجمد";
  const coffee = "أوغندي - روينزوري - مجفف (250غم)";
  assert.equal(dl.carrierFor([coffee, dl.DELIVERY_FEE_NAME]), "aramex");
  assert.equal(dl.carrierFor([cookies, dl.DELIVERY_FEE_NAME]), "own");
  assert.equal(dl.carrierFor(["LAS Frozen Cookies"]), "own");
  assert.equal(dl.carrierFor([cookies, coffee]), "both");
  assert.equal(dl.carrierFor(["LAS Box"]), "aramex", "the mini cookies in the box travel with the box");
  // the Aramex parcel weighs only what Aramex carries
  const line = (product_name) => ({ product_name, quantity: 1 });
  assert.equal(ax.estimateWeightKg({}, [line(coffee), line(cookies)]), ax.estimateWeightKg({}, [line(coffee)]));
});

test("the emails say who delivers the frozen cookies", () => {
  const order = (names) => ({
    order_number: "LAS20261208AAAAAAAAAA", total_amount: 64, payment_response_code: "", customer_notes: "",
    customers: { full_name: "Test", email: "c@example.test", phone: "0554789837", city: "Jeddah", address: "x" },
    order_items: names.map((product_name) => ({ product_name, quantity: 1, unit_price: 45, subtotal: 45 })),
  });
  const own = mail.buildCustomerEmail(order(["كوكيز لاس المجمد"]), "c@example.test");
  assert.ok(own.text.includes("We will deliver your order ourselves.") && !own.text.includes("Aramex"));
  const both = mail.buildCustomerEmail(order(["كوكيز لاس المجمد", "أكواب لاس الورقية"]), "c@example.test");
  assert.ok(both.html.includes("the rest comes by Aramex") && both.text.includes("the rest comes by Aramex"));
  assert.ok(mail.buildOwnerEmail(order(["كوكيز لاس المجمد"]), "paid", "o@example.test").text.includes("توصيله علينا"));
  assert.ok(!mail.buildOwnerEmail(order(["أكواب لاس الورقية"]), "paid", "o@example.test").text.includes("توصيله علينا"));
  assert.ok(mail.buildShippedEmail(order(["كوكيز لاس المجمد", "أكواب لاس الورقية"]), "55000000000", "c@example.test").text.includes("separately"));
});

test("LAS Box weighs as a box for Aramex", () => {
  assert.equal(ax.estimateWeightKg({}, [{ product_name: "LAS Box (ربع: أوغندي · ثمن: يمني)", quantity: 1 }]), 1.45);
});

test("products with a delivery area: the cart's cities are the cities every restricted item allows", () => {
  const lookup = (slug) => ({ frozen: { deliveryCities: ["جدة", "الرياض"] }, ice: { deliveryCities: ["جدة"] }, coffee: {} })[slug];
  assert.equal(dl.citiesAllowedFor(["coffee"], lookup), null);
  assert.deepEqual(dl.citiesAllowedFor(["coffee", "frozen"], lookup), ["جدة", "الرياض"]);
  assert.deepEqual(dl.citiesAllowedFor(["frozen", "ice"], lookup), ["جدة"]);
  assert.deepEqual(dl.citiesAllowedFor(["unknown-slug"], lookup), null);
  const allowed = ["جدة", "الرياض"];
  for (const ok of ["جدة", "جده", " الرياض ", "Jeddah", "riyadh"]) assert.equal(dl.cityIsAllowed(ok, allowed), true, ok);
  for (const no of ["الدمام", "مكة المكرمة", "Dammam", "", "قرية"]) assert.equal(dl.cityIsAllowed(no, allowed), false, no);
  assert.equal(dl.cityIsAllowed("الدمام", null), true, "no restriction, any city");
});

test("the payment endpoint refuses a restricted product going to another city before touching the database", async () => {
  const mug = bySlug("las-mug");
  mug.deliveryCities = ["جدة", "الرياض"]; // the shared catalog copy is changed for this test only
  const realFetch = globalThis.fetch;
  const realError = console.error;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    throw new Error("must not be called");
  };
  console.error = () => {};
  const env = {
    ALINMAPAY_ENV: "sandbox", ALINMAPAY_MERCHANT_KEY: "ab".repeat(32), ALINMAPAY_TERMINAL_ID: "TERTEST1", ALINMAPAY_TERMINAL_PASSWORD: "pw-test",
    ALINMAPAY_PAY_REQUEST_URL: "https://pg.alinmapay.com.sa/SB_Transactions/v2/payments/pay-request", ALINMAPAY_MERCHANT_IP: "203.0.113.9",
    SITE_URL: "http://localhost:8788", SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
  };
  const call = (city) =>
    createEp.onRequestPost({
      request: new Request("http://localhost:8788/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ slug: "las-mug", quantity: 1, color: "رمادي" }], customer: { name: "T", phone: "0554789837" }, city, address: "حي الملقا" }),
      }),
      env,
    });
  try {
    const res = await call("الدمام");
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "city_not_allowed" });
    assert.equal(calls, 0);
    // an allowed city passes this check and goes on to the database (the fake refuses it, which proves the check let it through)
    const next = await call("جدة");
    assert.notDeepEqual(await next.json(), { error: "city_not_allowed" });
    assert.ok(calls > 0);
  } finally {
    delete mug.deliveryCities;
    globalThis.fetch = realFetch;
    console.error = realError;
  }
});

test("brewing methods follow the owner's list: espresso, V60, or both", () => {
  const brew = (x) => bySlug(x).coffeeProfile.brew.ar;
  assert.equal(brew("salvador-la-majada"), "إسبريسو");
  for (const x of ["colombia-melo-yelo", "yemeni-premium", "colombia-strawberry", "monte-natural"]) assert.equal(brew(x), "مناسب للـ V60", x);
  for (const x of ["uganda-rwenzori", "hambela-natural"]) assert.equal(brew(x), "مناسب للـ V60 والإسبريسو", x);
});

test("the espresso recipe shows for Salvador, Uganda, Ethiopia and the Classic Box only", () => {
  const withEspresso = p.PRODUCTS.filter((x) => x.espresso).map((x) => x.slug).sort();
  assert.deepEqual(withEspresso, ["hambela-natural", "las-classic-box", "salvador-la-majada", "uganda-rwenzori"]);
  const ar = rec.espressoView("ar");
  const text = ar.rows.map((r) => r.label + " " + r.value).join(" | ") + " " + ar.method;
  for (const part of ["18 جم", "36 جم", "30–33 ثانية", "200–400", "93°", "9 بار", "50–100"]) assert.ok(text.includes(part), part);
  const en = rec.espressoView("en");
  assert.ok(en.rows.some((r) => r.value === "93°C") && en.rows.some((r) => r.value === "9 bar"));
  assert.equal(en.rows.length, ar.rows.length);
});

test("the coffee list alternates a 250 g and a 125 g coffee until the end", () => {
  const coffees = p.PRODUCTS.filter((x) => x.category === "coffee" && !x.hidden);
  for (const locale of ["ar", "en"]) {
    const sizes = p.sortBeanProducts(coffees, locale).map((x) => x.weights[0].id);
    assert.deepEqual(sizes, ["250g", "125g", "250g", "125g", "250g", "125g", "250g"], locale);
    assert.equal(p.sortBeanProducts(coffees, locale).length, coffees.length);
  }
});

test("paper cups: 20 per pack in two sizes, and the server wants one of them", () => {
  const cups = bySlug("las-paper-cups");
  assert.deepEqual(cups.sizes.map((x) => x.id), ["9oz", "12oz"]);
  for (const size of cups.sizes) {
    const r = store.priceItems([{ slug: "las-paper-cups", quantity: 1, weight: size.label, price: 1 }]);
    assert.equal(r.total, 22 + 19);
    assert.equal(r.items[0].options, size.label, "the order line says which size to pack");
    assert.deepEqual(size.images.slice(1), ["/products/las-paper-cups/stack-1.webp", "/products/las-paper-cups/stack-2.webp"], "both sizes show the stack photos after their own");
    for (const img of size.images) assert.ok(existsSync(join(root, "public", img)), img);
  }
  assert.equal(store.priceItems([{ slug: "las-paper-cups", quantity: 1, weight: "Large 12 oz" }]).total, 41);
  for (const weight of [undefined, "", "16 oz"]) {
    assert.throws(() => store.priceItems([{ slug: "las-paper-cups", quantity: 1, weight }]), /invalid_cart/);
  }
});

test("every 1 kg bag has its own three photos", () => {
  for (const slug of ["uganda-rwenzori", "salvador-la-majada", "monte-natural", "hambela-natural"]) {
    const kilo = bySlug(slug).weights.find((w) => w.id === "1kg");
    assert.deepEqual(kilo.images, [1, 2, 3].map((n) => `/products/${slug}/k-${n}.webp`), slug);
    for (const img of kilo.images) assert.ok(existsSync(join(root, "public", img)), img);
    assert.equal(bySlug(slug).weights.find((w) => w.id === "250g").images, undefined, "250 g uses the product's own photos");
  }
});

test("tea has the new description; frozen cookies are 60 SAR with free delivery, 3 days", () => {
  const tea = bySlug("las-tea");
  assert.ok(tea.description.startsWith("مزيج حصري من") && tea.description.includes("ثلاثة أنواع مختارة"));
  assert.ok(tea.descriptionEn.includes("three selected types"));
  const cookies = bySlug("las-frozen-cookies");
  assert.ok(cookies.specs.includes("التوصيل متاح ومجاني لجدة والرياض فقط.") && cookies.specs.includes("التحضير والتوصيل خلال 3 أيام."));
  assert.equal(cookies.specs.length, cookies.specsEn.length);
  // cookies alone: no delivery fee, even under SAR 100
  const alone = store.priceItems([{ slug: "las-frozen-cookies", quantity: 1 }]);
  assert.equal(alone.total, 60);
  assert.equal(alone.items.length, 1, "no fee line");
  const cookie = { name: "كوكيز لاس المجمد", price: 60, quantity: 1 };
  assert.equal(dl.deliveryFee([cookie]), 0);
  // cookies travel free but do not make the rest of the order free, and do not count towards the 100
  assert.equal(dl.deliveryFee([cookie, { name: "شاي لاس", price: 44, quantity: 1 }]), 19);
  assert.equal(dl.deliveryFee([{ ...cookie, quantity: 3 }, { name: "شاي لاس", price: 44, quantity: 1 }]), 19);
  assert.equal(dl.deliveryFee([cookie, { name: "شاي لاس", price: 44, quantity: 3 }]), 0, "the rest reaches 100 on its own");
  const mixed = store.priceItems([{ slug: "las-frozen-cookies", quantity: 1 }, { slug: "las-tea", quantity: 1 }]);
  assert.equal(mixed.total, 60 + 44 + 19);
  assert.equal(mixed.items.at(-1).name, dl.DELIVERY_FEE_NAME);
  assert.equal(store.priceItems([{ slug: "las-frozen-cookies", quantity: 2 }]).total, 120);
});

test("frozen cookies show the nutrition values from the label, in both languages", () => {
  const c = bySlug("las-frozen-cookies");
  const ar = c.specs.find((x) => x.startsWith("القيم الغذائية"));
  const en = c.specsEn.find((x) => x.startsWith("Nutrition"));
  for (const v of ["347", "24.3", "14.6", "0.2", "25.2", "9.2", "2.3", "3.4"]) assert.ok(ar.includes(v) && en.includes(v), v);
  assert.equal(c.specs.length, c.specsEn.length);
});

test("tea shows how to prepare it: 250 ml, 3 to 5 minutes, one bag a cup", () => {
  const prep = bySlug("las-tea").preparation;
  assert.equal(prep.steps.length, 4);
  const ar = [...prep.steps.map((x) => x.ar), prep.tip.ar, prep.note.ar].join(" ");
  for (const part of ["250 مل", "3 إلى 5 دقائق", "نصيحة لاس", "كيس واحد = كوب واحد"]) assert.ok(ar.includes(part), part);
  assert.ok(prep.steps.every((x) => x.en) && prep.tip.en && prep.note.en);
});

test("every coffee that can go in the box has a cut-out picture for it", () => {
  const { quarter, eighth } = bySlug("las-box").bundle;
  for (const slug of [...quarter, ...eighth]) assert.ok(existsSync(join(root, "public", "products", slug, "cutout.webp")), slug);
  for (const f of ["cut-glass.webp", "cut-cups.webp"]) assert.ok(existsSync(join(root, "public", "products", "las-box", f)), f);
});

test("the frozen cookies page says how to bake them", () => {
  const prep = bySlug("las-frozen-cookies").preparation;
  assert.equal(prep.title.ar, "طريقة تحضير الكوكيز");
  assert.ok(prep.steps[0].ar.includes("190") && prep.steps[0].ar.includes("8 – 10"));
  assert.ok(prep.steps[0].en.includes("190") && prep.steps[0].en.includes("8 – 10"));
});

test("a staff test code makes the order SAR 1, only while it is switched on", () => {
  const priced = store.priceItems([{ slug: "las-tea", quantity: 1 }, { slug: "las-frozen-cookies", quantity: 1 }]);
  const env = { TEST_CODE: "TRIAL-7Q", TEST_CODE_UNTIL: "2026-12-20" };
  const now = new Date("2026-12-15T09:00:00Z");
  assert.equal(store.applyTestCode(priced, "", env, now), priced, "no code, nothing changes");
  const test1 = store.applyTestCode(priced, " trial-7q ", env, now);
  assert.equal(test1.total, 1);
  assert.equal(test1.items.reduce((s, i) => s + i.unit_price * i.quantity, 0), 1, "the lines add up to the total");
  assert.equal(test1.items.length, 3, "both products and the test line; no delivery fee line");
  assert.ok(dl.isDeliveryFeeItem(test1.items.at(-1).name), "the test line is money, not a parcel");
  for (const [code, e, at] of [
    ["WRONG", env, now],
    ["TRIAL-7Q", {}, now],
    ["TRIAL-7Q", { TEST_CODE: "TRIAL-7Q" }, now],
    ["TRIAL-7Q", env, new Date("2026-12-20T21:00:00Z")], // already the 21st in Riyadh
  ]) assert.throws(() => store.applyTestCode(priced, code, e, at), /invalid_code/);
});
