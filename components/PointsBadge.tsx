"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { pointsFor, pointsText } from "@/lib/points";

/** The event the cart sends when something is added, so that product's points can celebrate. */
export const ADDED_EVENT = "las:added";

/** The points a price earns, as a small gold coffee bean chip. It spins and floats "+N" when the product is added. */
export function PointsBadge({ amount, slug }: { amount: number; slug: string }) {
  const { locale, t } = useLocale();
  const [burst, setBurst] = useState(0);
  const points = pointsFor(amount);

  useEffect(() => {
    const onAdded = (e: Event) => {
      if ((e as CustomEvent<string>).detail === slug) setBurst((n) => n + 1);
    };
    window.addEventListener(ADDED_EVENT, onAdded);
    return () => window.removeEventListener(ADDED_EVENT, onAdded);
  }, [slug]);

  if (!points) return null;

  return (
    <p className="relative mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#d9b99b] bg-[#f3e6d6] py-1 pe-3 ps-1.5 text-[11px] font-bold text-las-primary sm:text-xs">
      <Bean key={burst} spin={burst > 0} />
      <span>{t("earnPoints").replace("{points}", pointsText(points, locale))}</span>
      {burst > 0 && (
        <span key={`plus-${burst}`} dir="ltr" aria-hidden="true" className="las-points-plus pointer-events-none absolute -top-1 end-2 text-xs font-extrabold text-las-accent">
          +{points}
        </span>
      )}
    </p>
  );
}

export function Bean({ spin }: { spin?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 ${spin ? "las-bean-spin" : ""}`} aria-hidden="true">
      <circle cx="10" cy="10" r="10" fill="#c99a5b" />
      <ellipse cx="10" cy="10" rx="4.6" ry="6.4" fill="#5b3a24" transform="rotate(35 10 10)" />
      <path d="M13.2 5.6C9 8 11 12 6.8 14.4" fill="none" stroke="#c99a5b" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
