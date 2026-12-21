"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/components/LocaleProvider";

/** The paid order as a closed LAS box: taped, with an "on its way" mark stamped on it. */
export function SealedParcel({ orderId, to }: { orderId: string; to?: string }) {
  const { t } = useLocale();
  const stamp = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    stamp.current?.animate(
      [
        { transform: "rotate(-12deg) scale(2.6)", opacity: 0 },
        { transform: "rotate(-12deg) scale(1)", opacity: 1 },
      ],
      { duration: 450, delay: 350, easing: "cubic-bezier(.3,1.6,.5,1)", fill: "backwards" },
    );
  }, []);

  return (
    <div className="relative mx-auto max-w-sm overflow-hidden rounded-xl border-[3px] border-[#c08a57] bg-[#232f52] px-5 pb-6 pt-12">
      <span aria-hidden="true" className="absolute inset-x-0 top-4 h-6 bg-[#c08a57]" />
      <div className="relative rounded-sm bg-white p-4 text-center text-las-primary">
        <p className="font-brand text-lg">LAS CAFE</p>
        <p className="mt-2 text-xs text-las-muted">{t("orderNumber")}</p>
        <p dir="ltr" className="text-lg font-bold">{orderId}</p>
        {to && <p className="mt-1 break-words text-sm">{to}</p>}
        <span ref={stamp} className="mt-4 inline-block -rotate-12 rounded-md border-[3px] border-double border-green-700 px-4 py-1.5 text-base font-bold text-green-700">
          {t("onTheWay")}
        </span>
      </div>
    </div>
  );
}
