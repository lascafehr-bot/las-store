"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import { useAccount } from "@/lib/account-client";
import { getProductName } from "@/lib/i18n";
import { pointsText } from "@/lib/points";
import { getProductBySlug } from "@/lib/products";
import { cheapestReward } from "@/lib/rewards";

// The gifts printed on the card, easiest first.
const GIFTS = ["las-straw", "las-glass-cup", "las-granola", "las-mug"];

/** LAS Rewards on the home page as a small paper loyalty card: a navy stub, a tear line and a stamped gift in each place. */
export function StampCard() {
  const { locale } = useLocale();
  const en = locale === "en";
  const account = useAccount();
  const gifts = GIFTS.flatMap((slug) => {
    const p = getProductBySlug(slug);
    return p && !p.hidden ? [p] : [];
  });

  return (
    <section className="mx-auto max-w-xl px-4 py-6" aria-label={en ? "LAS Rewards" : "مكافآت لاس"}>
      <Link href="/rewards" className="flex overflow-hidden rounded-xl border border-[#d9c7b0] bg-[#fbf6ee] shadow-[0_6px_18px_-8px_rgba(61,72,100,0.45)] transition hover:-rotate-1">
        <span className="flex w-20 shrink-0 flex-col items-center justify-center gap-1 bg-las-primary px-2 text-center text-white">
          <Image src="/brand/las-cafe-logo.png" alt="LAS CAFE" width={64} height={40} className="h-auto w-14 brightness-0 invert" />
          <span className="text-[10px] font-bold opacity-85">{en ? "Rewards" : "مكافآت"}</span>
        </span>

        <span className="min-w-0 flex-1 border-s-2 border-dashed border-[#c9b394] px-3 py-2.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-extrabold text-las-primary">{en ? "Collect points, take your gift" : "اجمع نقاطك… وخذ هديتك"}</span>
            {!account.enabled && <span className="shrink-0 text-[10px] font-bold text-las-accent">{en ? "Soon" : "قريباً"}</span>}
          </span>
          <span className="mt-2 grid grid-cols-4 gap-1">
            {gifts.map((p, i) => (
              <span key={p.slug} className="flex flex-col items-center">
                {/* a rubber-stamp ring, each pressed a little differently */}
                <span className="relative block h-12 w-12 rounded-full border-2 border-[#8a5a3b]/45 p-0.5" style={{ transform: `rotate(${[-7, 5, -3, 8][i % 4]}deg)` }}>
                  <span className="relative block h-full w-full overflow-hidden rounded-full border border-dashed border-[#8a5a3b]/40">
                    <Image src={p.image} alt={getProductName(p, locale)} fill sizes="48px" className="object-contain mix-blend-multiply" />
                  </span>
                </span>
                <span className="mt-1 text-[10px] font-bold text-[#8a5a3b]">{pointsText(cheapestReward(p), locale)}</span>
              </span>
            ))}
          </span>
        </span>
      </Link>
    </section>
  );
}
