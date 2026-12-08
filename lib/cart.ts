export type CartItem = {
  lineId: string;
  slug: string;
  name: string;
  price: number;
  quantity: number;
  color?: string;
  weight?: string;
  /** For a build-your-own box: the chosen coffees (slugs) and their text in the language of the page. */
  picks?: { quarter: string; eighth: string };
  pickText?: string;
  image: string;
};

export const CART_STORAGE_KEY = "las-store-cart";

export function getLineId(item: {
  slug: string;
  color?: string;
  weight?: string;
  picks?: { quarter: string; eighth: string };
}): string {
  return [item.slug, item.color, item.weight, item.picks ? `${item.picks.quarter}+${item.picks.eighth}` : ""].filter(Boolean).join(":");
}

export function cartItemOptions(item: CartItem): string {
  return [item.color, item.weight, item.pickText].filter(Boolean).join(" · ");
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function readCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function writeCartToStorage(items: CartItem[]): void {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}
