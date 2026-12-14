// GET /api/account/me — whether sign-in is switched on, and the signed-in customer's points.
import { accountJson, accountReady, pointsBalance, sessionPhone } from "../../_lib/account";
import type { Env, PagesFunction } from "../../_lib/env";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  try {
    if (!accountReady(env)) return accountJson({ enabled: false });
    const phone = await sessionPhone(env, request);
    if (!phone) return accountJson({ enabled: true, signedIn: false });
    return accountJson({ enabled: true, signedIn: true, phone: `0${phone.slice(3)}`, balance: await pointsBalance(env, phone) });
  } catch (err) {
    console.error("account/me failed:", err instanceof Error ? err.message : err);
    return accountJson({ error: "unavailable" }, 502);
  }
};
