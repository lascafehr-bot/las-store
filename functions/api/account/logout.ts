// POST /api/account/logout
import { accountJson, sameOrigin, signedOutCookie } from "../../_lib/account";
import type { Env, PagesFunction } from "../../_lib/env";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) =>
  sameOrigin(request, env) ? accountJson({ signedIn: false }, 200, signedOutCookie) : accountJson({ error: "forbidden" }, 403);
