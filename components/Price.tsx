"use client";

import { useLocale } from "@/components/LocaleProvider";

type PriceSize = "card" | "detail" | "inline";

type PriceProps = {
  amount: number;
  size?: PriceSize;
  hint?: string;
  /** The price before the discount, shown struck through. */
  oldAmount?: number;
};

export function Price({ amount, size = "card", hint, oldAmount }: PriceProps) {
  const { locale } = useLocale();
  if (amount <= 0) return null;

  const number = amount.toLocaleString("en-US");
  const currency = locale === "en" ? "SAR" : "ر.س";

  const numberClass =
    size === "detail"
      ? "text-2xl font-bold"
      : size === "inline"
        ? "text-sm font-bold"
        : "text-sm font-bold";

  const currencyClass =
    size === "detail"
      ? "text-sm font-semibold text-las-accent"
      : "text-sm font-medium text-las-accent";

  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-las-primary">
      {oldAmount && oldAmount > amount ? (
        <span lang="en" dir="ltr" className="tabular-nums text-sm font-medium text-las-muted line-through">
          {oldAmount.toLocaleString("en-US")}
        </span>
      ) : null}
      <span lang="en" dir="ltr" className={`tabular-nums ${numberClass}`}>
        {number}
      </span>
      <span className={currencyClass}>{currency}</span>
      {hint ? (
        <span className="text-xs font-medium text-las-muted">/ {hint}</span>
      ) : null}
    </p>
  );
}
