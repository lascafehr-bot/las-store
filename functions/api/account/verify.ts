// POST /api/account/verify {phone, code} — checks the code and signs the customer in.
import { saudiMobile } from "../../../lib/phone";
import { accountJson, accountReady, checkCode, codeHash, sameOrigin, sessionCookie } from "../../_lib/account";
import type { Env, PagesFunction } from "../../_lib/env";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    if (!accountReady(env)) return accountJson({ error: "not_available" }, 503);
    if (!sameOrigin(request, env)) return accountJson({ error: "forbidden" }, 403);
    const body = (await request.json()) as { phone?: unknown; code?: unknown };
    const phone = typeof body.phone === "string" ? saudiMobile(body.phone) : null;
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!phone || !/^\d{6}$/.test(code) || (await checkCode(env, phone, await codeHash(env, phone, code))) !== true) {
      return accountJson({ error: "wrong_code" }, 400);
    }
    return accountJson({ signedIn: true }, 200, await sessionCookie(env, phone));
  } catch (err) {
    console.error("account/verify failed:", err instanceof Error ? err.message : err);
    return accountJson({ error: "unavailable" }, 502);
  }
};
