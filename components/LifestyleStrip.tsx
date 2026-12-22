"use client";

import { useLocale } from "@/components/LocaleProvider";
import { STORE_CONFIG } from "@/lib/config";

// The café photos, each sent as a postcard.
const CARDS = [
  { src: "/media/lifestyle-1.jpg?v=4", ar: "ركن القهوة", en: "The coffee corner" },
  { src: "/media/lifestyle-2.jpg?v=4", ar: "الرياض من نافذتنا", en: "Riyadh from our window" },
  { src: "/media/lifestyle-3.jpg?v=4", ar: "جلسة هادية", en: "A quiet seat" },
  { src: "/media/lifestyle-4.jpg?v=4", ar: "لاس كافيه", en: "LAS Cafe" },
  { src: "/media/lifestyle-5.jpg?v=5", ar: "محاصيلنا", en: "Our coffee" },
  { src: "/media/lifestyle-6.jpg?v=5", ar: "محمصتنا", en: "Our roastery" },
];

export function LifestyleStrip() {
  const { locale, t } = useLocale();

  return (
    <section className="pb-4">
      <div className="mx-auto w-full max-w-7xl px-4 pb-6 text-center sm:px-6 lg:px-8">
        <p className="text-lg font-semibold text-las-primary sm:text-xl">{t("learnMore")}</p>
        <a
          href={STORE_CONFIG.websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-sm text-las-muted transition-colors hover:text-las-accent sm:text-base"
        >
          {t("ourWebsite")}
        </a>
      </div>
      <ul className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-4 px-4 sm:grid-cols-3 sm:gap-7">
        {CARDS.map((card, i) => (
          <li key={card.src} className={`relative bg-white p-2 pb-3 shadow-md transition-transform duration-300 hover:rotate-0 ${i % 2 ? "rotate-2" : "-rotate-2"}`}>
            <span aria-hidden="true" className="absolute left-1 top-1 bg-[#232f52] px-1.5 py-1 text-[10px] font-bold text-white outline-2 -outline-offset-4 outline-dashed outline-white">
              LAS
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card.src} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <p className="mt-2 text-center text-xs font-bold text-las-primary sm:text-sm">{locale === "en" ? card.en : card.ar}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
