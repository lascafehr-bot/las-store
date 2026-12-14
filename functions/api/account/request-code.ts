// POST /api/account/request-code {phone} — sends a sign-in code to the number on WhatsApp.
import { saudiMobile } from "../../../lib/phone";
import { accountJson, accountReady, codeHash, newCode, sameOrigin, sendCode, startCode } from "../../_lib/account";
import type { Env, PagesFunction } from "../../_lib/env";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    if (!accountReady(env)) return accountJson({ error: "not_available" }, 503);
    if (!sameOrigin(request, env)) return accountJson({ error: "forbidden" }, 403);
    const body = (await request.json()) as { phone?: unknown };
    const phone = typeof body.phone === "string" ? saudiMobile(body.phone) : null;
    if (!phone) return accountJson({ error: "invalid_phone" }, 400);

    const code = newCode();
    const state = await startCode(env, phone, await codeHash(env, phone, code));
    if (state !== "ok") return accountJson({ error: state === "wait" ? "wait" : "too_many" }, 429);
    await sendCode(env, phone, code);
    return accountJson({ sent: true });
  } catch (err) {
    console.error("account/request-code failed:", err instanceof Error ? err.message : err);
    return accountJson({ error: "unavailable" }, 502);
  }
};
