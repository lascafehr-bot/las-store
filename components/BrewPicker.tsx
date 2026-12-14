"use client";

import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { RECIPE_TEXT, espressoView, recipeView, type BrewStyle } from "@/lib/recipes";

type Method = "hot" | "cold" | "espresso";

type BrewPickerProps = {
  /** The coffee these recipes are for, when a box holds more than one. */
  subtitle?: string;
  /** Pour-over (V60) style; a coffee without one shows no V60 boxes. */
  style?: BrewStyle;
  espresso?: boolean;
};

/** "How to brew": one box per method; a recipe opens only when its box is tapped. */
export function BrewPicker({ subtitle, style, espresso }: BrewPickerProps) {
  const { locale } = useLocale();
  const [open, setOpen] = useState<Method | null>(null);
  const text = RECIPE_TEXT[locale === "en" ? "en" : "ar"];
  const methods: { id: Method; label: string }[] = [
    ...(style ? [{ id: "hot" as const, label: `V60 ${text.hot}` }, { id: "cold" as const, label: `V60 ${text.cold}` }] : []),
    ...(espresso ? [{ id: "espresso" as const, label: text.espresso }] : []),
  ];
  if (!methods.length) return null;

  const pourOver = style && (open === "hot" || open === "cold") ? recipeView(style, open, locale) : null;
  const shot = open === "espresso" ? espressoView(locale) : null;
  const rows = pourOver?.rows ?? shot?.rows;

  return (
    <div className="border border-las-border bg-las-bg p-4 sm:p-6">
      <h2 className="text-sm font-bold text-las-primary">{text.heading}</h2>
      {subtitle && <p className="mt-1 text-xs text-las-muted">{subtitle}</p>}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {methods.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-expanded={open === m.id}
            onClick={() => setOpen(open === m.id ? null : m.id)}
            className={`flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-lg border p-2 text-center text-xs font-bold transition-colors sm:text-sm ${
              open === m.id ? "border-las-primary bg-las-primary text-white" : "border-las-border text-las-primary hover:border-las-primary"
            }`}
          >
            <MethodIcon method={m.id} />
            {m.label}
          </button>
        ))}
      </div>

      {rows && (
        <div className="mt-4">
          <dl className="space-y-1.5 text-sm text-las-muted">
            {rows.map((row) => (
              <div key={row.label} className="flex justify-between gap-4">
                <dt className="shrink-0">{row.label}</dt>
                <dd className="font-medium text-las-primary">{row.value}</dd>
              </div>
            ))}
          </dl>
          {pourOver && (
            <ol className="mt-4 space-y-1.5 border-t border-las-border pt-3 text-sm leading-relaxed text-las-muted">
              {pourOver.steps.map((step) => (
                <li key={step} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-las-accent" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          )}
          {shot && <p className="mt-4 border-t border-las-border pt-3 text-sm leading-relaxed text-las-muted">{shot.method}</p>}
        </div>
      )}
    </div>
  );
}

function MethodIcon({ method }: { method: Method }) {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current stroke-[1.5]" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      {method === "espresso" ? (
        // a cup on its saucer, with steam
        <path d="M5 10h11v4a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 11h1.5a2.5 2.5 0 010 5H16M4 22h13M9 3v3M13 3v3" />
      ) : (
        // the V60 cone over its cup; the iced one has an ice cube beside it
        <>
          <path d="M4 4h12l-4.5 8h-3zM7 12h6M6 15h8v4a2 2 0 01-2 2H8a2 2 0 01-2-2z" />
          {method === "cold" && <path d="M17 13h5v5h-5z" />}
        </>
      )}
    </svg>
  );
}
