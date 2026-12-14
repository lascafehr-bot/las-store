"use client";

import { useLocale } from "@/components/LocaleProvider";
import { FREE_DELIVERY_FROM, carrierFor, courierSubtotal, deliveryFee, type FeeLine } from "@/lib/delivery";
import { formatPrice } from "@/lib/i18n";

/** The delivery line of an order summary (free / the fee) with a hint of how much more makes it free. */
export function DeliveryRow({ lines, hint = true }: { lines: FeeLine[]; hint?: boolean }) {
  const { locale, t } = useLocale();
  const fee = deliveryFee(lines);
  const missing = Math.max(0, FREE_DELIVERY_FROM - courierSubtotal(lines));
  const mixed = carrierFor(lines.map((l) => l.name)) === "both";

  return (
    <>
      <div className="flex justify-between text-sm">
        <span className="text-las-muted">{t("deliveryRow")}</span>
        <span className={fee === 0 ? "font-semibold text-green-800" : "font-medium text-las-primary"}>
          {fee === 0 ? t("deliveryFree") : formatPrice(fee, locale)}
        </span>
      </div>
      {mixed && fee > 0 && <p className="text-xs text-las-muted">{t("cookiesNotCounted")}</p>}
      {hint && fee > 0 && missing > 0 && (
        <p className="text-xs text-las-accent">{t("addForFreeDelivery").replace("{amount}", formatPrice(missing, locale))}</p>
      )}
    </>
  );
}

/** The small "who delivers" card shown where the customer enters the delivery details. */
export function DeliveryCard({ names }: { names: string[] }) {
  const { t } = useLocale();
  const carrier = carrierFor(names);
  return (
    <div className="mb-4 flex items-start gap-3 border border-las-border bg-white/60 p-3 text-sm">
      <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 fill-none stroke-las-primary stroke-[1.6]" aria-hidden="true">
        <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.8 1.8 0 100-3.6A1.8 1.8 0 007 19zm10 0a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6z" strokeLinejoin="round" />
      </svg>
      <div>
        <p className="font-semibold text-las-primary">{t(carrier === "own" ? "deliveryByUs" : "deliveryByAramex")}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-las-muted">{t("deliveryRule")}</p>
        {carrier === "both" && <p className="mt-0.5 text-xs leading-relaxed text-las-muted">{t("deliveryMixed")}</p>}
      </div>
    </div>
  );
}
