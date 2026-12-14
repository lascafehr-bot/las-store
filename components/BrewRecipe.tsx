"use client";

import { useLocale } from "@/components/LocaleProvider";
import type { Preparation } from "@/lib/products";

export function PreparationCard({ preparation }: { preparation: Preparation }) {
  const { locale } = useLocale();
  const lang = locale === "en" ? "en" : "ar";

  return (
    <div className="border border-las-border bg-las-bg p-6">
      <h2 className="mb-4 text-sm font-bold text-las-primary">{preparation.title[lang]}</h2>
      <ol className="space-y-1.5 text-sm leading-relaxed text-las-muted">
        {preparation.steps.map((step) => (
          <li key={step.en} className="flex gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-las-accent" aria-hidden="true" />
            <span>{step[lang]}</span>
          </li>
        ))}
      </ol>
      {preparation.tip && <p className="mt-4 border-t border-las-border pt-3 text-sm leading-relaxed text-las-muted">{preparation.tip[lang]}</p>}
      {preparation.note && <p className="mt-2 text-sm font-medium text-las-primary">{preparation.note[lang]}</p>}
    </div>
  );
}
