// The free products points can buy. The rewards page and checkout show them; the server builds the order lines from
// this same list. Every product on sale is included, except the build-your-own box (its coffees have to be chosen).
import { redeemCost } from "./points";
import { getBeanWeights, getCatalogPrice, isBeanProduct, PRODUCTS, type Product } from "./products";

export type Reward = { key: string; slug: string; name: string; nameEn: string; option?: string; optionEn?: string; points: number };

export const rewardProducts = (): Product[] => PRODUCTS.filter((p) => !p.hidden && !p.bundle && getCatalogPrice(p) > 0);

/** The choices of one product: its weights, sizes or colours, or just itself. */
function choicesOf(p: Product): Reward[] {
  const base = { slug: p.slug, name: p.name, nameEn: p.nameEn ?? p.name };
  const choice = (id: string, option: string, optionEn: string | undefined, price: number): Reward => ({ ...base, key: `${p.slug}:${id}`, option, optionEn: optionEn ?? option, points: redeemCost(price) });
  if (isBeanProduct(p)) return getBeanWeights(p).filter((w) => (w.price ?? 0) > 0).map((w) => choice(w.id, w.label, w.labelEn, w.price ?? 0));
  if (p.sizes) return p.sizes.map((s) => choice(s.id, s.label, s.labelEn, s.price ?? p.price));
  if (p.colors?.length) return p.colors.map((c, i) => choice(String(i), c.label, c.labelEn, p.price));
  return [{ ...base, key: p.slug, points: redeemCost(p.price) }];
}

export const rewardOptions = (): Reward[] => rewardProducts().flatMap(choicesOf);

/** The fewest points that get a product in any of its choices. */
export const cheapestReward = (p: Product): number => Math.min(...choicesOf(p).map((o) => o.points));
