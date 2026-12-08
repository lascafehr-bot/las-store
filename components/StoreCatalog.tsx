"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CategoryPills, PREVIEW_COUNT } from "@/components/CategoryPills";
import { useLocale } from "@/components/LocaleProvider";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORIES, type CategoryId } from "@/lib/config";
import { getCategoryLabel } from "@/lib/i18n";
import { PRODUCTS, sortBeanProducts, type Product } from "@/lib/products";

function productsForCategory(category: CategoryId, locale: "ar" | "en"): Product[] {
  const products = PRODUCTS.filter((p) => p.category === category && !p.hidden);
  if (category === "coffee") return sortBeanProducts(products, locale);
  return products;
}

export function StoreCatalog() {
  const searchParams = useSearchParams();
  const active = (searchParams.get("category") as CategoryId | null) ?? "all";
  const { locale, t } = useLocale();

  if (active === "all") {
    return (
      <div id="products" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <CategoryPills />
        <div className="space-y-16 sm:space-y-20">
          {CATEGORIES.map((cat, sectionIndex) => {
            const products = productsForCategory(cat.id, locale);
            if (products.length === 0) return null;

            const preview =
              cat.id === "coffee" ? products : products.slice(0, PREVIEW_COUNT);

            return (
              <section key={cat.id}>
                <div className="mb-8 flex items-center justify-between gap-4">
                  <h2 className="text-base font-bold text-las-primary sm:text-lg">
                    {getCategoryLabel(cat.id, locale, "section")}
                  </h2>
                  <Link
                    href={`/?category=${cat.id}#products`}
                    className="shrink-0 text-sm text-las-muted transition-colors hover:text-las-accent"
                  >
                    {t("viewAll")}
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4 lg:gap-x-8">
                  {preview.map((product, i) => (
                    <ProductCard key={product.id} product={product} variant="compact" eager={sectionIndex === 0 && i < 4} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  const products = productsForCategory(active, locale);

  return (
    <div id="products" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <CategoryPills />

      {products.length === 0 ? (
        <p className="py-20 text-center text-las-muted">{t("noProductsInCategory")}</p>
      ) : (
        <>
          <h2 className="mb-8 text-base font-bold text-las-primary sm:text-lg">
            {getCategoryLabel(active, locale, "section")}
          </h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
            {products.map((product, i) => (
              <ProductCard key={product.id} product={product} variant="compact" eager={i < 4} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
