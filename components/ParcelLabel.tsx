"use client";

import { useLocale } from "@/components/LocaleProvider";

/** The parcel the customer is sending to themselves: its shipping label fills in while they type. */
export function ParcelLabel({ name, phone, city, address, count, total }: { name: string; phone: string; city: string; address: string; count: number; total: string }) {
  const { t } = useLocale();
  const place = [city, address.trim()].filter(Boolean).join("، ");
  const blank = "text-las-muted/60";
  return (
    <figure aria-label={t("parcelTitle")} className="relative rounded-xl border-[3px] border-[#c08a57] bg-[#232f52] p-4 pt-7">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 mx-auto h-5 w-24 bg-[#c08a57]" />
      <div className="rounded-sm bg-white p-4 text-las-primary">
        <div className="flex items-baseline justify-between border-b border-dashed border-[#b89a7c] pb-2">
          <span className="font-brand text-lg">LAS CAFE</span>
          <figcaption className="text-xs text-las-muted">{t("parcelTitle")}</figcaption>
        </div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
          <p className="mt-3 text-xs text-las-muted">{t("parcelTo")}</p>
          <p className={`break-words text-lg font-bold ${name.trim() ? "" : blank}`}>{name.trim() || t("parcelName")}</p>
          <p dir="ltr" className={`text-start text-sm rtl:text-right ${phone.trim() ? "" : blank}`}>{phone.trim() || "05xxxxxxxx"}</p>
          <p className={`mt-1 break-words text-sm leading-relaxed ${place ? "" : blank}`}>{place || t("parcelPlace")}</p>
          </div>
          {/* the postage stamp: the LAS bag and cup */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/parcel-stamp.webp" alt="" width={96} height={112} className="mt-3 h-28 w-24 shrink-0 -rotate-3 border-[5px] border-white object-cover outline-2 outline-dashed outline-[#c08a57]" />
        </div>
        <div className="mt-3 flex items-end justify-between border-t border-dashed border-[#b89a7c] pt-2">
          <span aria-hidden="true" className="h-7 w-28 bg-[repeating-linear-gradient(90deg,#3b2417_0_2px,transparent_2px_4px,#3b2417_4px_5px,transparent_5px_9px)]" />
          <span className="text-sm font-bold">
            {count} × · {total}
          </span>
        </div>
      </div>
    </figure>
  );
}
