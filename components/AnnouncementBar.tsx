"use client";

import { useLocale } from "@/components/LocaleProvider";

/** The thin welcome line above the home page banner. */
export function AnnouncementBar() {
  const { t } = useLocale();
  return <p className="w-full bg-las-primary px-4 py-2 text-center text-sm font-semibold text-white">{t("welcomeBar")}</p>;
}
