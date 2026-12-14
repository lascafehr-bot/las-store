"use client";

import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { useCart } from "@/components/CartProvider";
import { useLocale } from "@/components/LocaleProvider";
import { FREE_DELIVERY_FROM, courierSubtotal, deliveryFee, freeDeliverySuggestions } from "@/lib/delivery";
import { formatPrice, getProductName } from "@/lib/i18n";
import { getCatalogPrice, getCatalogWeight } from "@/lib/products";

/** How far the cart is from free delivery, with one-tap products that close the gap. */
export function FreeDeliveryBar() {
  const { items } = useCart();
  const { locale, t } = useLocale();
  const free = deliveryFee(items) === 0;
  const counted = courierSubtotal(items);
  const missing = Math.max(0, FREE_DELIVERY_FROM - counted);
  const percent = free ? 100 : Math.min(100, Math.round((counted / FREE_DELIVERY_FROM) * 100));
  const suggestions = free ? [] : freeDeliverySuggestions(counted, items.map((i) => i.slug));

  return (
    <section className="border border-las-border bg-white/60 p-4 sm:p-5">
      <p className={`text-sm font-bold ${free ? "text-green-800" : "text-las-primary"}`}>
        {free ? t("freeDeliveryReached") : t("freeDeliveryMissing").replace("{amount}", formatPrice(missing, locale))}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-las-border"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${free ? "bg-green-700" : "bg-las-accent"}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {suggestions.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {suggestions.map((product) => {
            const name = getProductName(product, locale);
            const weight = getCatalogWeight(product);
            return (
              <li key={product.slug} className="flex items-center gap-3">
                <Link href={`/products/${product.slug}`} className="relative h-16 w-16 shrink-0 bg-las-bg">
                  <Image src={product.image} alt={name} fill className="object-contain" sizes="64px" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-las-primary">{name}</p>
                  <p className="text-xs text-las-muted">{formatPrice(getCatalogPrice(product), locale)}</p>
                </div>
                <div className="shrink-0">
                  <AddToCartButton
                    slug={product.slug}
                    name={name}
                    price={getCatalogPrice(product)}
                    image={product.image}
                    weight={locale === "en" ? weight?.labelEn : weight?.label}
                    label={t("addShort")}
                    className="rounded-full bg-las-accent px-4 py-2 text-xs font-bold text-white hover:bg-las-accent-hover"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
