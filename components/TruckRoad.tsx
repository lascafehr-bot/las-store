"use client";

import { useLocale } from "@/components/LocaleProvider";
import { Truck } from "@/components/Truck";

/** The end of the home page: the LAS truck driving across. */
export function TruckRoad() {
  const { locale } = useLocale();
  const en = locale === "en";

  return (
    <div className="relative mt-10 h-24 overflow-hidden bg-[#232f52]">
      <p className="pt-3 text-center text-base font-bold text-white">{en ? "We bring your order to your door" : "طلبك يوصلك لبابك"}</p>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-4 border-b-[3px] border-dashed border-white/35" />
      <span aria-hidden="true" className={`las-drive absolute bottom-3.5 ${en ? "las-drive-right" : ""}`}>
        <Truck rtl={!en} className="h-12 w-[76px]" />
      </span>
    </div>
  );
}
