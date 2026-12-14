"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Bean } from "@/components/PointsBadge";
import { getProductName } from "@/lib/i18n";
import { REWARDS_LIVE, REWARD_SLUGS, pointsText, redeemCost } from "@/lib/points";
import { getCatalogPrice, getProductBySlug, type Product } from "@/lib/products";

const TEXT = {
  ar: { title: "مكافآت لاس", balance: "رصيدك", intro: "كل ريال يكسبك نقطة، واجمعها لتفتح المكافآت.", soon: "مكافآت لاس قريباً", soonNote: "اجمع نقاطك من الآن.", left: "باقي {points}", open: "متاحة لك", redeem: "استبدل", locked: "مقفلة", preview: "معاينة فقط: الرصيد تجريبي والاستبدال لم يُفعّل بعد." },
  en: { title: "LAS Rewards", balance: "Your balance", intro: "Earn a point for every riyal and unlock rewards.", soon: "LAS Rewards are coming soon", soonNote: "Start collecting your points now.", left: "{points} to go", open: "Unlocked", redeem: "Redeem", locked: "Locked", preview: "Preview only: the balance is made up and redeeming is not switched on yet." },
} as const;

export function RewardsPageContent() {
  const { locale } = useLocale();
  const text = TEXT[locale === "en" ? "en" : "ar"];
  // Until the login exists, a balance can only be tried on a local test server: /rewards?points=200
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!["localhost", "127.0.0.1"].includes(window.location.hostname)) return;
    const n = Number(new URLSearchParams(window.location.search).get("points") ?? 0);
    setBalance(Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
  }, []);

  if (!REWARDS_LIVE && balance === null) {
    return (
      <div className="px-4 py-24 text-center">
        <p className="text-xl font-bold text-las-primary">{text.soon}</p>
        <p className="mt-2 text-sm text-las-muted">{text.soonNote}</p>
      </div>
    );
  }

  const points = balance ?? 0;
  const rewards = REWARD_SLUGS.map((slug) => getProductBySlug(slug))
    .filter((p): p is Product => Boolean(p && !p.hidden))
    .map((product) => ({ product, cost: redeemCost(getCatalogPrice(product)) }))
    .sort((a, b) => a.cost - b.cost);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="rounded-3xl bg-las-primary px-5 py-7 text-center text-white">
        <h1 className="text-lg font-bold">{text.title}</h1>
        <p className="mt-3 text-xs opacity-80">{text.balance}</p>
        <p className="mt-1 flex items-center justify-center gap-2 text-3xl font-extrabold">
          <span className="scale-150">
            <Bean />
          </span>
          <span className="ms-1">{pointsText(points, locale)}</span>
        </p>
        <p className="mt-3 text-xs leading-relaxed opacity-80">{text.intro}</p>
      </header>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {rewards.map(({ product, cost }) => {
          const name = getProductName(product, locale);
          const open = points >= cost;
          const filled = Math.min(100, Math.round((points / cost) * 100));
          return (
            <li key={product.slug} className={`flex flex-col rounded-2xl border bg-las-bg p-3 ${open ? "border-[#c99a5b] shadow-[0_0_0_3px_rgba(201,154,91,0.25)]" : "border-las-border"}`}>
              {/* the picture is grey and fills with colour from the bottom as the points grow */}
              <div className="relative aspect-square">
                <Image src={product.image} alt={name} fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-contain p-2 opacity-35 grayscale" />
                <Image
                  src={product.image}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-contain p-2"
                  style={{ clipPath: `inset(${100 - filled}% 0 0 0)` }}
                />
                <span className={`absolute end-0 top-0 flex h-9 w-9 items-center justify-center rounded-full ${open ? "las-unlock bg-[#c99a5b]" : "bg-las-primary"}`}>
                  <Lock open={open} />
                  <span className="sr-only">{open ? text.open : text.locked}</span>
                </span>
              </div>
              <h2 className="mt-2 text-sm font-bold text-las-primary">{name}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-las-primary">
                <Bean />
                {pointsText(cost, locale)}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-las-border" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={filled}>
                <div className="h-full rounded-full bg-[#c99a5b]" style={{ width: `${filled}%` }} />
              </div>
              <div className="mt-auto pt-3">
                {open ? (
                  <button type="button" disabled className="w-full rounded-full bg-las-accent px-3 py-2 text-xs font-bold text-white">
                    {text.redeem}
                  </button>
                ) : (
                  <p className="py-2 text-center text-xs text-las-muted">{text.left.replace("{points}", pointsText(cost - points, locale))}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {!REWARDS_LIVE && <p className="mt-6 text-center text-xs text-las-muted">{text.preview}</p>}
    </div>
  );
}

function Lock({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-white stroke-[1.8]" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d={open ? "M8 11V7a4 4 0 017.7-1.5" : "M8 11V7a4 4 0 018 0v4"} />
    </svg>
  );
}
