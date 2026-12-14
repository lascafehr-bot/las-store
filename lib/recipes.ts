// Pour-over recipes shown on every coffee page. "premium" (the 125 g coffees) uses 88 degree water, "classic" (the 250 g coffees) 91.
import type { Locale } from "./i18n";

export type BrewStyle = "premium" | "classic";
type Pour = { toGram: number; waitSec?: number };

const HOT = { cupMl: 230, cupOz: 8, lightG: 20, strongG: 22, ice: 0, pours: [{ toGram: 40, waitSec: 30 }, { toGram: 80, waitSec: 20 }, { toGram: 130, waitSec: 20 }, { toGram: 180, waitSec: 20 }, { toGram: 280 }] as Pour[] };
const COLD = { cupMl: 300, cupOz: 9, lightG: 20, strongG: 23, ice: 140, pours: [{ toGram: 40, waitSec: 30 }, { toGram: 80, waitSec: 20 }, { toGram: 120, waitSec: 20 }, { toGram: 150 }] as Pour[] };

export const WATER_TEMP_C: Record<BrewStyle, number> = { premium: 88, classic: 91 };

export type RecipeRow = { label: string; value: string };
export type RecipeView = { rows: RecipeRow[]; steps: string[] };

const ORDINAL_AR = ["الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة"];
const ORDINAL_EN = ["1st", "2nd", "3rd", "4th", "5th"];

export const RECIPE_TEXT = {
  ar: { title: "طريقة التحضير - V60", heading: "طريقة التحضير", hot: "ساخن", cold: "بارد", espresso: "إسبريسو" },
  en: { title: "Brew recipe - V60", heading: "How to brew", hot: "Hot", cold: "Iced", espresso: "Espresso" },
} as const;

/** The recipe as plain rows and steps for one style, one drink (hot or iced) and one language. */
export function recipeView(style: BrewStyle, drink: "hot" | "cold", locale: Locale): RecipeView {
  const r = drink === "hot" ? HOT : COLD;
  const temp = WATER_TEMP_C[style];
  const en = locale === "en";
  const rows: RecipeRow[] = [
    { label: en ? "Cup size" : "حجم الكوب", value: en ? `${r.cupMl} ml (${r.cupOz} oz)` : `${r.cupMl} مل - ${r.cupOz} أونص` },
    { label: en ? "Ground coffee" : "البن المطحون", value: en ? `Light ${r.lightG} g · Strong ${r.strongG} g` : `خفيف ${r.lightG} جرام · قوي ${r.strongG} جرام` },
    { label: en ? "Water temperature" : "حرارة الماء", value: `${temp}°C` },
  ];
  if (r.ice) rows.push({ label: en ? "Ice" : "وزن الثلج", value: en ? `${r.ice} g` : `${r.ice} جرام` });
  const steps = r.pours.map((p, i) => {
    const last = i === r.pours.length - 1;
    if (en) return `${ORDINAL_EN[i]} pour: up to ${p.toGram} g${last ? "" : `, then wait ${p.waitSec} seconds`}`;
    return `الصبة ${ORDINAL_AR[i]}: حتى ${p.toGram} جرام${last ? "" : `، ثم توقف ${p.waitSec} ثانية`}`;
  });
  return { rows, steps };
}

/** The espresso recipe (the same for every espresso coffee). */
export function espressoView(locale: Locale): { title: string; rows: RecipeRow[]; method: string } {
  if (locale === "en") {
    return {
      title: "Brew recipe - Espresso",
      rows: [
        { label: "Coffee dose", value: "18 g" },
        { label: "Yield", value: "36 g" },
        { label: "Extraction time", value: "30–33 seconds" },
        { label: "Grind", value: "Espresso (200–400 microns)" },
        { label: "Temperature", value: "93°C" },
        { label: "Pressure", value: "9 bar" },
        { label: "Water", value: "50–100 ppm of magnesium and calcium" },
      ],
      method: "Use espresso coffee with a fine, even grind. Set the machine to 93°C and 9 bar, and extract for 30–33 seconds to get 36 g.",
    };
  }
  return {
    title: "طريقة التحضير - إسبريسو",
    rows: [
      { label: "كمية القهوة", value: "18 جم" },
      { label: "الناتج", value: "36 جم" },
      { label: "وقت الاستخلاص", value: "30–33 ثانية" },
      { label: "درجة الطحن", value: "إسبريسو (200–400 ميكرون)" },
      { label: "الحرارة", value: "93° مئوية" },
      { label: "الضغط", value: "9 بار" },
      { label: "الماء", value: "50–100 جزء في المليون من المغنيسيوم والكالسيوم" },
    ],
    method: "استخدم قهوة مخصصة للإسبريسو بطحن ناعم ومتوازن، واضبط الماكينة على 93° و9 بار، واستخلص لمدة 30–33 ثانية للحصول على 36 جم.",
  };
}
