"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { useAccount } from "@/lib/account-client";
import { saudiMobile } from "@/lib/phone";

// Sign-in with a code sent on WhatsApp. Until the server says it is switched on, the page only says "soon".
const TEXT = {
  ar: { title: "تسجيل الدخول", intro: "أهلاً بك في لاس، ادخل برقم جوالك للمتابعة.", welcome: "أهلاً بك", signedIn: "تم تسجيل دخولك.", rewards: "نقاطي ومكافآتي", shop: "متابعة التسوق", phone: "رقم الجوال", send: "أرسل الرمز على واتساب", code: "رمز التحقق", sent: "اكتب الرمز المكوّن من 6 أرقام المرسل إلى {phone}", enter: "دخول", change: "تغيير الرقم", badPhone: "اكتب رقم جوال سعودي صحيح، مثل 05XXXXXXXX.", badCode: "الرمز 6 أرقام.", later: "تابع التسوق بدون تسجيل", soon: "تسجيل الدخول قريباً", logout: "تسجيل الخروج", wait: "انتظر دقيقة قبل طلب رمز جديد.", tooMany: "طلبت الرمز مرات كثيرة. حاول لاحقاً.", wrong: "الرمز غير صحيح أو انتهت صلاحيته.", failed: "تعذر الإرسال. حاول مرة أخرى." },
  en: { title: "Sign in", intro: "Welcome to LAS. Enter your mobile number to continue.", welcome: "Welcome", signedIn: "You are signed in.", rewards: "My points and rewards", shop: "Keep shopping", phone: "Mobile number", send: "Send the code on WhatsApp", code: "Verification code", sent: "Enter the 6-digit code sent to {phone}", enter: "Sign in", change: "Change number", badPhone: "Enter a valid Saudi mobile number, like 05XXXXXXXX.", badCode: "The code is 6 digits.", later: "Keep shopping without signing in", soon: "Sign-in is coming soon", logout: "Sign out", wait: "Wait a minute before asking for a new code.", tooMany: "Too many codes requested. Try again later.", wrong: "That code is wrong or has expired.", failed: "Something went wrong. Please try again." },
} as const;

/** Arabic keyboards type Arabic digits; the numbers are read as ordinary ones. */
const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

const FIELD = "w-full rounded-xl border border-las-border bg-white px-4 py-3 text-center text-lg tracking-widest outline-none focus:border-las-primary";
const BUTTON = "w-full rounded-full bg-las-primary py-3.5 text-sm font-bold text-white hover:bg-las-primary-hover";

export function LoginPageContent() {
  const { locale } = useLocale();
  const text = TEXT[locale === "en" ? "en" : "ar"];
  const account = useAccount();
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const open = account.enabled;
  const done = account.signedIn;

  async function post(path: string, body: object) {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, error: res.ok ? "" : String((await res.json().catch(() => null))?.error ?? "") };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (step === "phone" && !saudiMobile(phone)) return setError(text.badPhone);
    if (step === "code" && !/^[0-9]{6}$/.test(code)) return setError(text.badCode);
    setBusy(true);
    try {
      const res = step === "phone" ? await post("/api/account/request-code", { phone }) : await post("/api/account/verify", { phone, code });
      if (!res.ok) setError(res.error === "wait" ? text.wait : res.error === "too_many" ? text.tooMany : res.error === "wrong_code" ? text.wrong : res.error === "invalid_phone" ? text.badPhone : text.failed);
      else if (step === "phone") setStep("code");
      else window.location.assign("/login"); // a full load, so the icon at the top knows too
    } catch {
      setError(text.failed);
    }
    setBusy(false);
  }

  async function signOut() {
    await post("/api/account/logout", {}).catch(() => undefined);
    window.location.assign("/login");
  }

  if (account.loading) return <div className="min-h-[50vh]" />;

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <div className="rounded-3xl border border-las-border bg-las-bg p-6 text-center">
        <svg viewBox="0 0 24 24" className="mx-auto h-14 w-14 fill-none stroke-las-primary stroke-[1.4]" aria-hidden="true" strokeLinecap="round">
          <circle cx="12" cy="12" r="10.5" />
          <circle cx="12" cy="9.5" r="3.5" />
          <path d="M5.5 19c1.4-3 3.8-4.2 6.5-4.2s5.1 1.2 6.5 4.2" />
        </svg>
        <h1 className="mt-4 text-xl font-bold text-las-primary">{!open ? text.soon : done ? text.welcome : text.title}</h1>
        {open && done && (
          <div className="mt-2 space-y-3">
            <p className="text-sm text-las-muted">
              {text.signedIn} <span dir="ltr">{account.phone}</span>
            </p>
            <Link href="/rewards" className={`block ${BUTTON}`}>
              {text.rewards}
            </Link>
            <button type="button" onClick={signOut} className="text-sm text-las-muted underline">
              {text.logout}
            </button>
          </div>
        )}
        {open && !done && (
          <form onSubmit={submit} className="mt-2 space-y-4" noValidate>
            <p className="text-sm leading-relaxed text-las-muted">{step === "phone" ? text.intro : text.sent.replace("{phone}", phone)}</p>
            {step === "phone" ? (
              <input key="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" aria-label={text.phone} placeholder="05XXXXXXXX" value={phone} maxLength={15} onChange={(e) => setPhone(latinDigits(e.target.value))} className={FIELD} />
            ) : (
              <input key="code" type="text" inputMode="numeric" autoComplete="one-time-code" dir="ltr" aria-label={text.code} placeholder="------" value={code} maxLength={6} autoFocus onChange={(e) => setCode(latinDigits(e.target.value))} className={FIELD} />
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className={`${BUTTON} disabled:opacity-60`}>
              {step === "phone" ? text.send : text.enter}
            </button>
            {step === "code" && (
              <button type="button" onClick={() => { setStep("phone"); setCode(""); setError(""); }} className="text-sm text-las-muted underline">
                {text.change}
              </button>
            )}
          </form>
        )}
        <Link href="/" className="mt-5 block text-sm font-medium text-las-accent">
          {done ? text.shop : text.later}
        </Link>
      </div>
    </div>
  );
}
