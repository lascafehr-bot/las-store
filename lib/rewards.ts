// The free products points can buy. The checkout shows them; the server builds the order lines from this same list.
import { redeemCost, REWARD_SLUGS } from "./points";
import { getCatalogPrice, getProductBySlug } from "./products";

export type Reward = { key: string; slug: string; size?: string; name: string; nameEn: string; sizeLabel?: string; sizeLabelEn?: string; points: number };

export const rewardOptions = (): Reward[] =>
  REWARD_SLUGS.flatMap((slug) => {
    const p = getProductBySlug(slug);
    if (!p || p.hidden) return [];
    const base = { slug, name: p.name, nameEn: p.nameEn ?? p.name };
    if (!p.sizes) return [{ ...base, key: slug, points: redeemCost(getCatalogPrice(p)) }];
    return p.sizes.map((s) => ({ ...base, key: `${slug}:${s.id}`, size: s.id, sizeLabel: s.label, sizeLabelEn: s.labelEn, points: redeemCost(s.price ?? p.price) }));
  });
