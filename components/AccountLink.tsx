"use client";

import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import { useAccount } from "@/lib/account-client";

/** The person icon beside the cart. It only appears once sign-in is switched on. */
export function AccountLink() {
  const { locale } = useLocale();
  const { enabled, signedIn } = useAccount();
  if (!enabled) return null;
  return (
    <Link href="/login" aria-label={locale === "en" ? "Sign in" : "تسجيل الدخول"} className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-las-cream hover:text-las-cream/70">
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.5]" aria-hidden="true" strokeLinecap="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5c1.5-4 4.3-5.5 7.5-5.5s6 1.5 7.5 5.5" />
      </svg>
      {signedIn && <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-green-600" />}
    </Link>
  );
}
