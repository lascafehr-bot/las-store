// Customer sign-in with a WhatsApp code, and the points that go with the mobile number.
import type { Env } from "./env";
import { rest } from "./store";

const SESSION_DAYS = 30;
const COOKIE = "las_session";
const enc = new TextEncoder();

/** Sign-in stays off (the pages say "soon") until every one of these is set. */
export const accountReady = (env: Env): boolean =>
  Boolean((env.SESSION_SECRET?.length ?? 0) >= 32 && env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID && env.WHATSAPP_TEMPLATE && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);

export const accountJson = (body: unknown, status = 200, cookie?: string) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(cookie ? { "Set-Cookie": cookie } : {}) },
  });

export const sameOrigin = (request: Request, env: Env): boolean => {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(env.SITE_URL).origin;
};

async function hmac(env: Env, text: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const codeHash = (env: Env, phone: string, code: string) => hmac(env, `otp:${phone}:${code}`);

/** Six random digits, every value equally likely. */
export function newCode(): string {
  const n = new Uint32Array(1);
  do crypto.getRandomValues(n);
  while (n[0] >= 4_294_000_000);
  return String(n[0] % 1_000_000).padStart(6, "0");
}

export async function sessionCookie(env: Env, phone: string, now = Date.now()): Promise<string> {
  const body = `${phone}.${Math.floor(now / 1000) + SESSION_DAYS * 86_400}`;
  return `${COOKIE}=${body}.${await hmac(env, `session:${body}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86_400}`;
}

export const signedOutCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

/** The signed-in mobile number (9665XXXXXXXX), or null: no cookie, changed by hand, or expired. */
export async function sessionPhone(env: Env, request: Request, now = Date.now()): Promise<string | null> {
  if (!accountReady(env)) return null;
  const match = /(?:^|;\s*)las_session=(9665\d{8})\.(\d{10})\.([0-9a-f]{64})/.exec(request.headers.get("Cookie") ?? "");
  if (!match) return null;
  const [, phone, expires, signature] = match;
  const expected = await hmac(env, `session:${phone}.${expires}`);
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0 && Number(expires) * 1000 > now ? phone : null;
}

/** Sends the code with the approved WhatsApp "authentication" template (Meta's Cloud API). */
export async function sendCode(env: Env, phone: string, code: string): Promise<void> {
  const res = await fetch(`https://graph.facebook.com/${env.WHATSAPP_API_VERSION || "v23.0"}/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone,
      type: "template",
      template: {
        name: env.WHATSAPP_TEMPLATE,
        language: { code: env.WHATSAPP_LANG || "ar" },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`WhatsApp send failed (HTTP ${res.status})`);
}

const rpc = <T>(env: Env, name: string, args: object) => rest<T>(env, `rpc/${name}`, { method: "POST", body: JSON.stringify(args) });

export const startCode = (env: Env, phone: string, hash: string) => rpc<"ok" | "wait" | "limit">(env, "store_otp_start", { p_phone: phone, p_hash: hash });
export const checkCode = (env: Env, phone: string, hash: string) => rpc<boolean>(env, "store_otp_check", { p_phone: phone, p_hash: hash });
export const pointsBalance = async (env: Env, phone: string) => Number((await rpc<number>(env, "store_points_balance", { p_phone: phone })) ?? 0);
export const redeemPoints = (env: Env, phone: string, orderNumber: string, points: number) =>
  rpc<boolean>(env, "store_redeem_points", { p_phone: phone, p_order_number: orderNumber, p_points: points });
