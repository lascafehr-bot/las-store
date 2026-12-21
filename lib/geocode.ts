import { CITY_ALIASES, SAUDI_CITIES } from "@/lib/cities";
import type { GeoPoint } from "@/lib/delivery";

export type Place = {
  /** Arabic name from our city list, when the location is in one of them. */
  city?: string;
  /** The place name as the map gives it, for cities that are not in the list. */
  otherCity?: string;
  /** District, street and building number, as far as the map knows them. */
  address: string;
};

function listedCity(name: string): string | undefined {
  const c = name.trim();
  return SAUDI_CITIES.find((x) => x.ar === (CITY_ALIASES[c] ?? c) || x.en.toLowerCase() === c.toLowerCase())?.ar;
}

/** Turns the customer's coordinates into a written address (OpenStreetMap). Null when nothing useful is found. */
export async function findPlace(point: GeoPoint, locale: "ar" | "en"): Promise<Place | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${point.lat}&lon=${point.lng}&accept-language=${locale}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return null;
    const a: Record<string, string> = (await res.json())?.address ?? {};
    if (a.country_code !== "sa") return null;
    const names = [a.city, a.town, a.village, a.municipality, a.county, a.state].filter(Boolean);
    const city = names.map(listedCity).find(Boolean);
    const otherCity = city ? undefined : (a.city ?? a.town ?? a.village)?.slice(0, 30);
    const address = [a.neighbourhood ?? a.suburb ?? a.quarter, a.road, a.house_number]
      .filter(Boolean)
      .join(locale === "en" ? ", " : "، ")
      .slice(0, 150);
    return { city, otherCity, address };
  } catch {
    return null;
  }
}
