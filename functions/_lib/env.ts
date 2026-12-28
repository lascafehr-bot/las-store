// Server-side environment for Cloudflare Pages Functions.
// Every value here is a secret or server-only setting: set them in the Cloudflare
// Pages dashboard (or .dev.vars locally). Never prefix them with NEXT_PUBLIC_.
export interface Env {
  // Which gateway NEW orders are paid with: "clickpay", or anything else / unset for AlinmaPay.
  PAYMENT_GATEWAY?: string;
  CLICKPAY_SERVER_KEY?: string; // secret
  CLICKPAY_PROFILE_ID?: string; // the number shown in the ClickPay dashboard
  CLICKPAY_ENV?: string; // explicit, no default: "sandbox" (test key) or "production" (live key)
  CLICKPAY_BASE_URL?: string; // optional, default https://secure.clickpay.com.sa
  ALINMAPAY_MERCHANT_KEY: string;
  ALINMAPAY_TERMINAL_ID: string;
  ALINMAPAY_TERMINAL_PASSWORD: string;
  // Explicit on purpose, no default: "sandbox" or "production". Drives the order label and safety checks.
  ALINMAPAY_ENV: string;
  // Sandbox: optional (defaults to the guide's sandbox URL). Production: required, never defaulted.
  ALINMAPAY_PAY_REQUEST_URL?: string;
  // IP address of the server calling AlinmaPay. The sandbox Transaction Inquiry answers 622 "Invalid IP Address"
  // without it (confirmed with a paid transaction: with merchantIp the same inquiry returns 000).
  // Sandbox: optional but recommended. Production: required (and must look like an IPv4/IPv6 address).
  ALINMAPAY_MERCHANT_IP?: string;
  // Public https origin of the store, e.g. https://shop.lascafe.sa (used for the receipt URL).
  SITE_URL: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  // Staff test orders: while TEST_CODE is set and TEST_CODE_UNTIL (YYYY-MM-DD, Riyadh, inclusive) has not passed, that
  // code makes an order cost SAR 1. Remove either one to switch it off. Never put the code itself in the repository.
  TEST_CODE?: string; // secret
  TEST_CODE_UNTIL?: string; // secret
  // Marketing gift codes: each one (comma-separated) makes a single order free, up to SAR 300 of products, until
  // FREE_CODES_UNTIL (YYYY-MM-DD, Riyadh, inclusive). Never put the codes in the repository.
  FREE_CODES?: string; // secret
  FREE_CODES_UNTIL?: string; // secret
  // Like FREE_CODES (same limit and last day), but the order costs SAR 1, paid by card. One paid order per code.
  ONE_SAR_CODES?: string; // secret
  // Customer sign-in and points (functions/_lib/account.ts). Off until the first four are all set (as type Secret).
  SESSION_SECRET?: string; // secret: 32 or more random characters
  WHATSAPP_TOKEN?: string; // secret: permanent access token of the WhatsApp Business Platform
  WHATSAPP_PHONE_ID?: string; // secret: the sending number's id
  WHATSAPP_TEMPLATE?: string; // secret: name of the approved authentication template
  WHATSAPP_LANG?: string; // template language, default ar
  WHATSAPP_API_VERSION?: string; // default v23.0
  // Order emails (Resend). All optional: without RESEND_API_KEY and EMAIL_FROM no email is sent and nothing else changes.
  RESEND_API_KEY?: string; // secret
  EMAIL_FROM?: string; // e.g. "LAS CAFE <orders@lascafe.sa>" (the domain must be verified in Resend)
  ORDER_ALERT_EMAIL?: string; // where the owner's "order paid / needs review" alert goes
  // Aramex shipping (functions/_lib/aramex.ts). All optional: without them the shipping endpoints answer "not configured".
  // On Cloudflare Pages with a wrangler.jsonc, add every one of these as type Secret (plain-text variables are ignored).
  ARAMEX_ENV?: string; // explicit, no default: "uat" (Aramex test system) or "production"
  ARAMEX_USERNAME?: string; // secret: the aramex.com login Aramex registered for the API
  ARAMEX_PASSWORD?: string; // secret
  ARAMEX_ACCOUNT_PIN?: string; // secret
  ARAMEX_ACCOUNT_NUMBER?: string;
  ARAMEX_ENTITY?: string; // e.g. RUH
  ARAMEX_COUNTRY?: string; // default SA
  ARAMEX_SHIPPER_NAME?: string; // who the parcel is sent by, e.g. LAS CAFE
  ARAMEX_SHIPPER_PHONE?: string;
  ARAMEX_SHIPPER_EMAIL?: string; // also used as the consignee email when the customer gave none (Aramex requires one)
  ARAMEX_SHIPPER_CITY?: string; // Aramex city name, e.g. Riyadh
  ARAMEX_SHIPPER_ADDRESS?: string; // pickup address
  ARAMEX_PRODUCT_GROUP?: string; // default DOM
  ARAMEX_PRODUCT_TYPE?: string; // default ONP (to be confirmed by Aramex: ONP / CDS / OND appear in their documents)
  ARAMEX_LABEL_REPORT_ID?: string; // default 9729 (Aramex's samples use 9729 and 9201)
  ARAMEX_PACKAGING_KG?: string; // added to every parcel, default 0.15
  ARAMEX_DEFAULT_ITEM_KG?: string; // for items whose weight is not in their name, default 0.5
  ARAMEX_GOODS_DESCRIPTION?: string; // default Coffee
  ARAMEX_BASE_URL?: string; // tests only: replaces the Aramex address
  // Sandbox payments normally use a LOCAL test database. Set to "true" only to deliberately write sandbox
  // orders into a hosted Supabase project (never the one shared with real customers).
  ALLOW_SANDBOX_ON_HOSTED_DB?: string;
}

export function isLocalHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "host.docker.internal";
}

// Minimal Cloudflare Pages Functions handler type.
export type PagesFunction<E> = (ctx: {
  request: Request;
  env: E;
  // Lets background work (order emails) finish after the response has been sent. Provided by Cloudflare.
  waitUntil?: (promise: Promise<unknown>) => void;
}) => Response | Promise<Response>;

/** Plain syntax check only (IPv4 with octets 0-255, or something that looks like IPv6). */
export function looksLikeIp(value: string): boolean {
  const v4 = value.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) return v4.slice(1).every((o) => Number(o) <= 255);
  return value.includes(":") && /^[0-9a-fA-F:.]+$/.test(value) && value.length <= 45;
}

export const ALINMAPAY_SANDBOX_URL =
  "https://pg.alinmapay.com.sa/SB_Transactions/v2/payments/pay-request";

export function requireEnv(env: Env): void {
  const clickpay = env.PAYMENT_GATEWAY === "clickpay";
  const wanted = clickpay
    ? (["CLICKPAY_ENV", "CLICKPAY_SERVER_KEY", "CLICKPAY_PROFILE_ID"] as const)
    : (["ALINMAPAY_ENV", "ALINMAPAY_MERCHANT_KEY", "ALINMAPAY_TERMINAL_ID", "ALINMAPAY_TERMINAL_PASSWORD"] as const);
  const missing = [...wanted, "SITE_URL" as const, "SUPABASE_URL" as const, "SUPABASE_SERVICE_ROLE_KEY" as const].filter((k) => !env[k]);
  if (missing.length) throw new Error(`Missing server configuration: ${missing.join(", ")}`);
  const modeName = clickpay ? "CLICKPAY_ENV" : "ALINMAPAY_ENV";
  const mode = env[modeName];
  if (mode !== "sandbox" && mode !== "production") {
    throw new Error(`${modeName} must be "sandbox" or "production"`);
  }
  let dbHost: string;
  try {
    dbHost = new URL(env.SUPABASE_URL).hostname;
  } catch {
    throw new Error("SUPABASE_URL is not a valid URL");
  }
  // Guard against the most damaging mistake: sandbox (fake) payments recorded in the real, shared database.
  if (mode === "sandbox" && !isLocalHost(dbHost) && env.ALLOW_SANDBOX_ON_HOSTED_DB !== "true") {
    throw new Error("Refusing to run sandbox payments against a hosted database (set ALLOW_SANDBOX_ON_HOSTED_DB=true only for a dedicated test project)");
  }
  if (mode === "production" && isLocalHost(dbHost)) {
    throw new Error(`${modeName} is production but SUPABASE_URL points at a local database`);
  }
  if (clickpay) {
    if (!/^[0-9]+$/.test(env.CLICKPAY_PROFILE_ID ?? "")) throw new Error("CLICKPAY_PROFILE_ID must be a number");
    return;
  }
  if (env.ALINMAPAY_ENV === "production" && !env.ALINMAPAY_PAY_REQUEST_URL) {
    throw new Error("ALINMAPAY_PAY_REQUEST_URL must be set explicitly when ALINMAPAY_ENV is production");
  }
  if (env.ALINMAPAY_ENV === "production" && !env.ALINMAPAY_MERCHANT_IP) {
    throw new Error("ALINMAPAY_MERCHANT_IP must be set when ALINMAPAY_ENV is production (the Inquiry is rejected without it)");
  }
  if (env.ALINMAPAY_MERCHANT_IP && !looksLikeIp(env.ALINMAPAY_MERCHANT_IP)) {
    throw new Error("ALINMAPAY_MERCHANT_IP is not a valid IPv4/IPv6 address");
  }
  if (!/^[0-9a-fA-F]+$/.test(env.ALINMAPAY_MERCHANT_KEY) || ![32, 48, 64].includes(env.ALINMAPAY_MERCHANT_KEY.length)) {
    throw new Error("ALINMAPAY_MERCHANT_KEY has an unexpected format (expected 32/48/64 hex characters)");
  }
}
