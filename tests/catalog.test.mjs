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
  },
  bundle: true,
  platform: "node",
  format: "esm",
  outdir,
  logLevel: "error",
});
const load = (n) => import(pathToFileURL(join(outdir, `${n}.js`)).href);
const [p, rec, store, ax, dl, cfg, mail, pol] = await Promise.all([load("products"), load("recipes"), load("store"), load("aramex"), load("delivery"), load("config"), load("email"), load("policies")]);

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
  assert.deepEqual(bySlug("uganda-rwenzori").images, ["/products/uganda-rwenzori/d-1.webp", "/products/uganda-rwenzori/d-2.webp"]);
  assert.deepEqual(bySlug("salvador-la-majada").images, ["/products/salvador-la-majada/d-1.webp"]);
  const mug = bySlug("las-mug");
  assert.deepEqual(mug.colors.find((c) => c.id === "grey").images.map((x) => x.split("/").pop()), ["g-1-side.webp", "g-2-front.webp", "g-3-car.webp", "g-4-gym.webp"]);
  assert.deepEqual(mug.colors.find((c) => c.id === "pink").images.map((x) => x.split("/").pop()), ["b-1-side.webp", "b-2-front.webp", "b-3-table.webp", "b-4-hand.webp"]);
});

test("the 125 g coffees use the premium recipe, the 250 g coffees the classic one", () => {
  for (const s of ["yemeni-premium", "colombia-strawberry", "colombia-melo-yelo"]) assert.equal(bySlug(s).brewStyle, "premium", s);
  for (const s of ["uganda-rwenzori", "hambela-natural", "monte-natural", "salvador-la-majada"]) assert.equal(bySlug(s).brewStyle, "classic", s);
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
  assert.equal(dl.deliveryFee(0), 19);
  assert.equal(dl.deliveryFee(93), 19);
  assert.equal(dl.deliveryFee(99.99), 19);
  assert.equal(dl.deliveryFee(100), 0);
  assert.equal(dl.deliveryFee(100.01), 0);
  assert.equal(dl.deliveryFee(335), 0);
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
