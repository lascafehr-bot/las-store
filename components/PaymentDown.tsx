"use client";

import { useLocale } from "@/components/LocaleProvider";
import { buildWhatsAppUrl } from "@/lib/config";

/** Shown when the payment page cannot be opened: tells the customer what happened and keeps the order within reach. */
export function PaymentDown({ lines }: { lines: string[] }) {
  const { t } = useLocale();
  return (
    <div role="alert" className="rounded-xl border-[3px] border-[#c08a57] bg-white p-4 text-center">
      <p className="text-base font-bold text-las-primary">{t("payDownTitle")}</p>
      <p className="mt-2 text-sm leading-relaxed text-las-muted">{t("payDownText")}</p>
      <a
        href={buildWhatsAppUrl([t("payDownMessage"), "", ...lines].join("\n"))}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block rounded-lg bg-[#25D366] py-3.5 text-sm font-semibold text-white hover:bg-[#1fb855]"
      >
        {t("payDownButton")}
      </a>
    </div>
  );
}
