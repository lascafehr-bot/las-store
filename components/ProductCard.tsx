"use client";

import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import { useLocale } from "@/components/LocaleProvider";
import { PointsBadge } from "@/components/PointsBadge";
import { Price } from "@/components/Price";
import { getProductDescription, getProductName } from "@/lib/i18n";
import {
  discountPercent,
  getCatalogPrice,
  getCatalogWeight,
  type Product,
} from "@/lib/products";

type ProductCardProps = {
  product: Product;
  variant?: "compact" | "default";
  /** Load the picture straight away instead of waiting for the visitor to scroll to it (first row only). */
  eager?: boolean;
};

export function ProductCard({ product, variant = "default", eager = false }: ProductCardProps) {
  const { locale, t } = useLocale();
  const name = getProductName(product, locale);
  const description = getProductDescription(product, locale);
  const catalogPrice = getCatalogPrice(product);
  const catalogWeight = getCatalogWeight(product);
  const weightHint = locale === "en" ? catalogWeight?.labelEn : catalogWeight?.label;

  return (
    <article className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-las-bg"
      >
        {product.image ? (
          <Image
            src={product.image}
            alt={name}
            fill
            loading={eager ? "eager" : undefined}
            className={`object-contain transition-transform duration-500 group-hover:scale-[1.02] ${
              product.category === "coffee" || product.slug === "las-granola" || product.slug === "las-mug" ? "" : "p-4"
              // leaves room under the picture so the delivery note never covers the product
            } ${product.ownDelivery ? "pb-11 sm:pb-14" : ""}`}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        ) : null}
        {discountPercent(product) > 0 && (
          <span className="absolute left-3 top-3 bg-red-700 px-2 py-0.5 text-[11px] font-bold text-white">
            {t("discountBadge").replace("{pct}", String(discountPercent(product)))}
          </span>
        )}
        {product.ownDelivery && (
          <span className="absolute bottom-1 left-1/2 w-max max-w-[94%] -translate-x-1/2 whitespace-pre-line rounded-2xl bg-las-primary px-3 py-1 text-center text-[10px] font-bold leading-snug text-white sm:bottom-2 sm:text-xs">
            {t("freeDeliveryBadge")}
          </span>
        )}
        {product.badge && (
          <span className="absolute right-3 top-3 bg-las-accent px-2 py-0.5 text-[10px] font-semibold text-white">
            {product.badge}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1 pt-4">
        <Link href={`/products/${product.slug}`}>
          <h3 className="text-sm font-bold leading-snug text-las-primary transition-colors group-hover:text-las-accent">
            {name}
          </h3>
        </Link>

        {variant === "default" && description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-las-muted sm:text-sm">
            {description}
          </p>
        )}

        {catalogPrice > 0 && (
          <div className="mt-auto pt-3">
            <Price amount={catalogPrice} hint={weightHint} oldAmount={product.oldPrice} />
            <PointsBadge amount={catalogPrice} slug={product.slug} />
            <CatalogAddToCart product={product} />
          </div>
        )}
      </div>
    </article>
  );
}

function CatalogAddToCart({ product }: { product: Product }) {
  const { locale, t } = useLocale();
  const name = getProductName(product, locale);
  const catalogPrice = getCatalogPrice(product);
  const defaultColor = product.colors?.[0];
  const weight = getCatalogWeight(product);
  const colorLabel =
    locale === "en" ? defaultColor?.labelEn ?? defaultColor?.label : defaultColor?.label;
  const weightText = locale === "en" ? weight?.labelEn : weight?.label;

  if (product.bundle || product.sizes) {
    return (
      <Link
        href={`/products/${product.slug}`}
        className="mt-3 flex w-full items-center justify-center rounded-full bg-las-accent px-3 py-2.5 text-xs font-bold text-white hover:bg-las-accent-hover"
      >
        {t(product.bundle ? "chooseCoffees" : "chooseSize")}
      </Link>
    );
  }

  return (
    <AddToCartButton
      slug={product.slug}
      name={name}
      price={catalogPrice}
      image={defaultColor?.images[0] ?? product.image}
      color={colorLabel}
      weight={weightText}
      className="mt-3 rounded-full bg-las-accent px-3 py-2.5 text-xs font-bold text-white hover:bg-las-accent-hover"
      showIcon
    />
  );
}
