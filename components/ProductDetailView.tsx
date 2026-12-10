"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrewRecipe, EspressoRecipe, PreparationCard } from "@/components/BrewRecipe";
import { CoffeeProfileSheet } from "@/components/CoffeeProfileSheet";
import { useCart } from "@/components/CartProvider";
import { useLocale } from "@/components/LocaleProvider";
import { Price } from "@/components/Price";
import { type CategoryId } from "@/lib/config";
import { SAUDI_CITIES } from "@/lib/cities";
import type { BrewStyle } from "@/lib/recipes";
import {
  getCategoryLabel,
  getProductDescription,
  getProductName,
} from "@/lib/i18n";
import {
  discountPercent,
  getBeanWeights,
  getProductBySlug,
  hasKilogramOption,
  isBeanProduct,
  type Product,
} from "@/lib/products";

type ProductDetailViewProps = {
  product: Product;
};

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const { locale, t } = useLocale();
  const isBean = isBeanProduct(product);
  const beanWeights = getBeanWeights(product);
  const defaultColor = product.colors?.[0];
  const [selectedColorId, setSelectedColorId] = useState(defaultColor?.id ?? "");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [weightId, setWeightId] = useState(
    beanWeights.find((w) => (w.price ?? 0) > 0)?.id ?? beanWeights[0]?.id ?? "250g",
  );
  const [sizeId, setSizeId] = useState(product.sizes?.[0]?.id ?? "");
  const [added, setAdded] = useState(false);
  const [picks, setPicks] = useState({ quarter: "", eighth: "" });

  const name = getProductName(product, locale);
  const altName = locale === "en" ? product.name : product.nameEn;
  const fullDescription = getProductDescription(product, locale);
  const specsList = (locale === "en" ? product.specsEn ?? product.specs : product.specs) ?? [];

  const selectedColor =
    product.colors?.find((c) => c.id === selectedColorId) ?? defaultColor;

  const weightLabel = beanWeights.find((w) => w.id === weightId);
  // The chosen weight can have its own photos (e.g. the 1 kg bag); without them the product's photos stay.
  const weightImages = isBean ? weightLabel?.images : undefined;
  const selectedSize = product.sizes?.find((s) => s.id === sizeId);
  const sizeText = locale === "en" ? selectedSize?.labelEn : selectedSize?.label;
  const galleryImages = (selectedColor?.images ?? selectedSize?.images ?? weightImages ?? product.images ?? [product.image]).filter(Boolean);

  const activeImage = galleryImages[activeImageIndex] ?? product.image;
  const colorLabel =
    locale === "en" ? selectedColor?.labelEn ?? selectedColor?.label : selectedColor?.label;
  const weightText = locale === "en" ? weightLabel?.labelEn : weightLabel?.label;
  const selectedPrice = isBean ? (weightLabel?.price ?? 0) : (selectedSize?.price ?? product.price);

  function selectColor(colorId: string) {
    setSelectedColorId(colorId);
    setActiveImageIndex(0);
  }

  function selectWeight(id: string) {
    setWeightId(id);
    setActiveImageIndex(0);
  }

  function selectSize(id: string) {
    setSizeId(id);
    setActiveImageIndex(0);
  }

  const pickName = (slug: string) => {
    const p = getProductBySlug(slug);
    return p ? getProductName(p, locale) : "";
  };
  const needsPicks = Boolean(product.bundle) && !(picks.quarter && picks.eighth);

  function addToCart() {
    if (needsPicks) return;
    addItem({
      slug: product.slug,
      name,
      price: selectedPrice,
      image: activeImage,
      color: colorLabel,
      weight: isBean ? weightText : sizeText,
      picks: product.bundle ? picks : undefined,
      pickText: product.bundle ? `${t("quarterWord")}: ${pickName(picks.quarter)} · ${t("eighthWord")}: ${pickName(picks.eighth)}` : undefined,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  function buyNow() {
    if (needsPicks) return;
    addToCart();
    router.push("/checkout");
  }

  const canPurchase = selectedPrice > 0 && !product.hidden;

  // Recipes: a coffee shows its own; a ready-made box shows the recipe of its coffees; a build-your-own box shows the
  // recipe of each coffee the customer has picked (a coffee without a pour-over recipe, like Salvador, shows none).
  const bundle = product.bundle;
  const recipes: { style: BrewStyle; subtitle?: string }[] = isBean
    ? product.brewStyle
      ? [{ style: product.brewStyle }]
      : []
    : product.brewStyles
      ? product.brewStyles.map((style) => ({ style }))
      : bundle
        ? (["quarter", "eighth"] as const).flatMap((key) => {
            const picked = picks[key] ? getProductBySlug(picks[key]) : undefined;
            return picked?.brewStyle ? [{ style: picked.brewStyle, subtitle: getProductName(picked, locale) }] : [];
          })
        : [];

  // The espresso recipe: a coffee or box marked for it, or each espresso coffee picked in a build-your-own box.
  const espressoCards: (string | undefined)[] = bundle
    ? (["quarter", "eighth"] as const).flatMap((key) => {
        const picked = picks[key] ? getProductBySlug(picks[key]) : undefined;
        return picked?.espresso ? [getProductName(picked, locale)] : [];
      })
    : product.espresso
      ? [product.brewStyles ? t("espressoInBox") : undefined]
      : [];

  const cityNames = product.deliveryCities
    ?.map((ar) => (locale === "en" ? SAUDI_CITIES.find((c) => c.ar === ar)?.en ?? ar : ar))
    .join(locale === "en" ? " and " : " و");

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="space-y-4">
        <div className="relative aspect-square w-full overflow-hidden bg-las-bg">
          {activeImage ? (
            <Image
              key={activeImage}
              src={activeImage}
              alt={name}
              fill
              className={
                product.category === "coffee"
                  ? "object-cover"
                  : product.slug === "las-granola"
                    ? "object-contain"
                    : product.slug === "las-mug"
                      ? "object-contain"
                      : "object-contain p-6"
              }
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          ) : null}
          {product.badge && (
            <span className="absolute right-4 top-4 bg-las-accent px-3 py-1 text-xs font-semibold text-white">
              {product.badge}
            </span>
          )}
        </div>

        {galleryImages.length > 1 && (
          <div className="flex flex-wrap gap-2" key={`${selectedColorId || "gallery"}-${isBean ? weightId : ""}`}>
            {galleryImages.map((img, index) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImageIndex(index)}
                className={`relative h-20 w-20 overflow-hidden border-2 bg-las-bg transition-colors ${
                  activeImageIndex === index
                    ? "border-las-primary"
                    : "border-transparent hover:border-las-border"
                }`}
              >
                <Image
                  src={img}
                  alt=""
                  fill
                  className={product.category === "coffee" ? "object-cover" : "object-contain p-1"}
                  sizes="80px"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5 lg:py-6">
        <h1 className="text-3xl font-bold text-las-primary sm:text-4xl">{name}</h1>
        {altName && altName !== name && (
          <p className="text-sm text-las-muted">{altName}</p>
        )}

        {selectedPrice > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <Price amount={selectedPrice} size="detail" hint={isBean ? weightText : undefined} oldAmount={product.oldPrice} />
            {discountPercent(product) > 0 && (
              <span className="rounded-sm bg-red-700 px-2 py-0.5 text-xs font-bold text-white">
                {t("discountBadge").replace("{pct}", String(discountPercent(product)))}
              </span>
            )}
          </div>
        ) : isBean ? (
          <p className="text-xl font-semibold text-las-primary">{t("priceByWeight")}</p>
        ) : null}

        {cityNames && <p className="text-sm font-medium text-red-700">{t("deliveryCitiesNote").replace("{cities}", cityNames)}{product.ownDelivery ? ` ${t("deliveryByUs")}.` : ""}</p>}

        {isBean && product.coffeeProfile ? (
          <CoffeeProfileSheet
            name={name}
            description={fullDescription}
            profile={product.coffeeProfile}
          />
        ) : (
          fullDescription && (
            <div>
              <h2 className="mb-2 text-sm font-semibold text-las-primary">{t("fullDescription")}</h2>
              <p className="whitespace-pre-line text-sm leading-[1.9] text-las-muted">{fullDescription}</p>
            </div>
          )
        )}

        {product.colors && product.colors.length > 0 && (
          <div>
            <p className="mb-3 text-sm font-semibold text-las-primary">
              {t("color")}: {colorLabel}
            </p>
            <div className="flex flex-wrap gap-3">
              {product.colors.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => selectColor(color.id)}
                  className={`flex items-center gap-2 rounded-sm border px-4 py-2 text-sm transition-colors ${
                    selectedColorId === color.id
                      ? "border-las-primary bg-las-primary/5 text-las-primary"
                      : "border-las-border text-las-muted hover:border-las-primary/40"
                  }`}
                >
                  <span
                    className="h-5 w-5 rounded-full border border-las-border"
                    style={{ backgroundColor: color.swatch }}
                  />
                  {locale === "en" ? color.labelEn : color.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {bundle && (
          <div className="space-y-5">
            {(["quarter", "eighth"] as const).map((key) => (
              <div key={key}>
                <p className="mb-2 text-sm font-semibold text-las-primary">{t(key === "quarter" ? "pickQuarter" : "pickEighth")}</p>
                <div className="flex flex-wrap gap-2">
                  {bundle[key].map((slug) => {
                    const coffee = getProductBySlug(slug);
                    if (!coffee) return null;
                    const on = picks[key] === slug;
                    return (
                      <button
                        key={slug}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setPicks((current) => ({ ...current, [key]: slug }))}
                        className={`rounded-sm border px-4 py-2 text-sm transition-colors ${
                          on ? "border-las-primary bg-las-primary/5 text-las-primary" : "border-las-border text-las-muted hover:border-las-primary/40"
                        }`}
                      >
                        {getProductName(coffee, locale)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {product.sizes && (
          <div>
            <p className="mb-2 text-xs text-las-muted">{t("size")}</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size.id}
                  type="button"
                  aria-pressed={sizeId === size.id}
                  onClick={() => selectSize(size.id)}
                  className={`rounded-sm border px-4 py-2 text-sm transition-colors ${
                    sizeId === size.id ? "border-las-primary bg-las-primary text-white" : "border-las-border text-las-primary hover:border-las-primary"
                  }`}
                >
                  {locale === "en" ? size.labelEn : size.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isBean && (
          <div>
            <h2 className="mb-3 text-sm font-semibold text-las-primary">{t("options")}</h2>
            <p className="mb-2 text-xs text-las-muted">{t("weight")}</p>
            <div className="flex flex-wrap gap-2">
              {beanWeights.map((weight) => (
                <button
                  key={weight.id}
                  type="button"
                  onClick={() => selectWeight(weight.id)}
                  className={`rounded-sm border px-4 py-2 text-sm transition-colors ${
                    weightId === weight.id
                      ? "border-las-primary bg-las-primary/5 text-las-primary"
                      : "border-las-border text-las-muted hover:border-las-primary/40"
                  }`}
                >
                  {locale === "en" ? weight.labelEn : weight.label}
                </button>
              ))}
            </div>
            {hasKilogramOption(product) && (
              <p className="mt-3 text-xs leading-relaxed text-las-muted">{t("availableKg")}</p>
            )}
          </div>
        )}

        {recipes.map((r, i) => (
          <BrewRecipe key={`${r.style}-${i}-${r.subtitle ?? ""}`} style={r.style} subtitle={r.subtitle} />
        ))}

        {espressoCards.map((subtitle) => (
          <EspressoRecipe key={subtitle ?? "espresso"} subtitle={subtitle} />
        ))}

        {product.preparation && <PreparationCard preparation={product.preparation} />}

        {specsList.length > 0 && !isBean && (
          <div className="border border-las-border bg-las-bg p-6">
            <h2 className="mb-4 text-sm font-bold text-las-primary">
              {t("specs")}
            </h2>
            <ul className="space-y-2.5 text-sm leading-relaxed text-las-muted">
              {specsList.map((spec) => (
                <li key={spec} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-las-accent" />
                  {spec}
                </li>
              ))}
            </ul>
          </div>
        )}

        {product.hidden && <p className="text-sm font-semibold text-las-accent">{t("productSoon")}</p>}
        {canPurchase && needsPicks && <p className="text-sm text-las-accent">{t("pickBoth")}</p>}
        {canPurchase && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={addToCart}
              disabled={needsPicks}
              className="flex-1 rounded-sm border border-las-primary px-8 py-3.5 text-sm font-semibold text-las-primary transition-colors hover:bg-las-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {added ? t("addedToCart") : t("addToCart")}
            </button>
            <button
              type="button"
              onClick={buyNow}
              disabled={needsPicks}
              className="flex-1 rounded-sm bg-las-primary px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-las-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("buyNow")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

type ProductPageShellProps = {
  product: Product;
};

export function ProductPageShell({ product }: ProductPageShellProps) {
  const { locale, t } = useLocale();

  return (
    <div className="bg-las-bg">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-14">
        <Link
          href="/"
          className="mb-8 inline-flex text-sm font-medium text-las-muted hover:text-las-primary"
        >
          {t("backToProducts")}
        </Link>

        <Link
          href={`/?category=${product.category}`}
          className="mb-6 inline-flex text-xs font-bold text-las-accent hover:text-las-accent-hover"
        >
          {getCategoryLabel(product.category as CategoryId, locale, "section")}
        </Link>

        <ProductDetailView product={product} />
      </div>
    </div>
  );
}
