// LAS reward points: one point for each riyal of products (the delivery fee earns nothing).
import type { Locale } from "./i18n";

export const pointsFor = (amount: number): number => Math.max(0, Math.floor(amount));

/** "9 نقاط" / "44 نقطة" / "44 points". */
export function pointsText(points: number, locale: Locale): string {
  if (locale === "en") return `${points} ${points === 1 ? "point" : "points"}`;
  return `${points} ${points >= 3 && points <= 10 ? "نقاط" : "نقطة"}`;
}

// ---- spending points --------------------------------------------------------------------------------------------------
/** A free product costs this many points for each riyal of its price (tea, SAR 44 = 352 points). */
export const REDEEM_PER_RIYAL = 8;
/** The products that can be had with points. */
export const REWARD_SLUGS = ["las-straw", "las-glass-cup", "las-paper-cups", "las-tea"];
export const redeemCost = (price: number): number => Math.round(price * REDEEM_PER_RIYAL);
/** Logging in and redeeming need the WhatsApp codes; until then the live page only says "soon". */
export const REWARDS_LIVE = false;
