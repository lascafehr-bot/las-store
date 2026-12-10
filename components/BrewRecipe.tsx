"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import type { Preparation } from "@/lib/products";
import { RECIPE_TEXT, espressoView, recipeView, type BrewStyle } from "@/lib/recipes";

export function BrewRecipe({ style, subtitle }: { style: BrewStyle; subtitle?: string }) {
  const { locale } = useLocale();
  const [drink, setDrink] = useState<"hot" | "cold">("hot");
  const text = RECIPE_TEXT[locale === "en" ? "en" : "ar"];
  const view = recipeView(style, drink, locale);

  return (
    <div className="border border-las-border bg-las-bg p-6">
      <h2 className={`text-sm font-bold text-las-primary ${subtitle ? "mb-1" : "mb-4"}`}>{text.title}</h2>
      {subtitle && <p className="mb-4 text-xs text-las-muted">{subtitle}</p>}
      <div className="mb-4 flex gap-2" role="tablist">
        {(["hot", "cold"] as const).map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={drink === d}
            onClick={() => setDrink(d)}
            className={`rounded-sm border px-4 py-1.5 text-sm transition-colors ${
              drink === d ? "border-las-primary bg-las-primary text-white" : "border-las-border text-las-muted hover:border-las-primary/40"
            }`}
          >
            {text[d]}
          </button>
        ))}
      </div>
      <dl className="mb-4 space-y-1.5 text-sm text-las-muted">
        {view.rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt>{row.label}</dt>
            <dd className="font-medium text-las-primary">{row.value}</dd>
          </div>
        ))}
      </dl>
      <ol className="space-y-1.5 border-t border-las-border pt-3 text-sm leading-relaxed text-las-muted">
        {view.steps.map((step) => (
          <li key={step} className="flex gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-las-accent" aria-hidden="true" />
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function EspressoRecipe({ subtitle }: { subtitle?: string }) {
  const { locale } = useLocale();
  const view = espressoView(locale);

  return (
    <div className="border border-las-border bg-las-bg p-6">
      <h2 className={`text-sm font-bold text-las-primary ${subtitle ? "mb-1" : "mb-4"}`}>{view.title}</h2>
      {subtitle && <p className="mb-4 text-xs text-las-muted">{subtitle}</p>}
      <dl className="mb-4 space-y-1.5 text-sm text-las-muted">
        {view.rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="shrink-0">{row.label}</dt>
            <dd className="font-medium text-las-primary">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-las-border pt-3 text-sm leading-relaxed text-las-muted">{view.method}</p>
    </div>
  );
}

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
