"use client";

import { Bean } from "@/components/PointsBadge";
import { useAccount } from "@/lib/account-client";
import { pointsText } from "@/lib/points";
import { rewardOptions } from "@/lib/rewards";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useCart } from "@/components/CartProvider";
import { DeliveryCard, DeliveryRow } from "@/components/DeliverySummary";
import { ParcelLabel } from "@/components/ParcelLabel";
import { PaymentDown } from "@/components/PaymentDown";
import { useLocale } from "@/components/LocaleProvider";
import { formatPrice } from "@/lib/i18n";
import { cartItemOptions } from "@/lib/cart";
import { SAUDI_CITIES } from "@/lib/cities";
import { findPlace } from "@/lib/geocode";
import { citiesAllowedFor, cityIsAllowed, deliveryFee, normalizeShortCode, type GeoPoint } from "@/lib/delivery";
import { saudiMobile } from "@/lib/phone";
import { saveLastOrder, type Order } from "@/lib/orders";

const OTHER_CITY = "__other";
// shown as buttons; the rest of the list sits behind "more cities"
const QUICK_CITIES = ["جدة", "الرياض", "مكة المكرمة", "المدينة المنورة", "الدمام", "الخبر"];
const BIG = "w-full rounded-lg border border-las-border bg-white px-3 py-3 text-base outline-none focus:border-las-primary";
const STEPS = ["stepYou", "stepWhere", "stepPay"] as const;

/** The free products the signed-in customer can add with their points. */
function RewardPicker({ balance, chosen, onChange }: { balance: number; chosen: string[]; onChange: (keys: string[]) => void }) {
  const { locale, t } = useLocale();
  const all = rewardOptions();
  const spent = all.filter((o) => chosen.includes(o.key)).reduce((sum, o) => sum + o.points, 0);
  // only what can be had now (and what is already ticked), so the list stays short
  const options = all.filter((o) => chosen.includes(o.key) || o.points <= balance - spent).sort((a, b) => a.points - b.points);
  return (
    <fieldset className="border border-[#d9b99b] bg-[#f3e6d6] p-4">
      <legend className="sr-only">{t("usePoints")}</legend>
      <p className="flex items-center gap-2 text-sm font-bold text-las-primary">
        <Bean />
        {t("usePoints")} · {t("pointsLeft")}: {pointsText(balance - spent, locale)}
      </p>
      {!options.length && <p className="mt-2 text-xs text-las-muted">{t("collectMore")}</p>}
      <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
        {options.map((o) => {
          const on = chosen.includes(o.key);
          const size = locale === "en" ? o.optionEn : o.option;
          return (
            <li key={o.key}>
              <label className="flex items-center gap-2 text-sm text-las-primary">
                <input type="checkbox" checked={on} onChange={() => onChange(on ? chosen.filter((k) => k !== o.key) : [...chosen, o.key])} />
                <span className="flex-1">
                  {locale === "en" ? o.nameEn : o.name}
                  {size ? ` (${size})` : ""}
                </span>
                <span className="shrink-0 text-xs font-bold">{pointsText(o.points, locale)}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

export function CheckoutForm() {
  const router = useRouter();
  const { items, total } = useCart();
  const { locale, t } = useLocale();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [citySel, setCitySel] = useState("");
  const [cityOther, setCityOther] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [point, setPoint] = useState<GeoPoint | null>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [locError, setLocError] = useState(false);
  const city = citySel === OTHER_CITY ? cityOther : citySel;
  // Products with a delivery area (e.g. frozen goods): the order can only go to those cities.
  const [rewards, setRewards] = useState<string[]>([]);
  const allowedCities = citiesAllowedFor([...items.map((i) => i.slug), ...rewards.map((key) => key.split(":")[0])]);
  const cityBlocked = Boolean(allowedCities && city.trim() && !cityIsAllowed(city, allowedCities));
  const allowedNames = (allowedCities ?? [])
    .map((ar) => (locale === "en" ? SAUDI_CITIES.find((c) => c.ar === ar)?.en ?? ar : ar))
    .join(locale === "en" ? " and " : " و");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [code, setCode] = useState("");
  const account = useAccount();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const [moreCities, setMoreCities] = useState(false);
  const [filled, setFilled] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const autoAddress = useRef("");
  const top = useRef<HTMLFormElement>(null);

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-las-muted">{t("emptyCartCheckout")}</p>
      </div>
    );
  }

  function useMyLocation() {
    setLocError(false);
    if (!navigator.geolocation) return setLocError(true);
    setLocBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPoint(here);
        const place = await findPlace(here, locale === "en" ? "en" : "ar");
        if (place?.city) {
          setCitySel(place.city);
          setMoreCities(false);
        } else if (place?.otherCity) {
          setCitySel(OTHER_CITY);
          setCityOther(place.otherCity);
        }
        const found = place?.address ?? "";
        if (found) {
          // an address the customer wrote is never replaced
          const previous = autoAddress.current;
          autoAddress.current = found;
          setAddress((typed) => (!typed.trim() || typed === previous ? found : typed));
        }
        setFilled(Boolean(found));
        setError("");
        setLocBusy(false);
      },
      () => {
        setLocError(true);
        setLocBusy(false);
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  function goTo(next: number) {
    setError("");
    setStep(next);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /** What is still wrong on a step, as a message; empty when the step is complete. */
  function stepError(n: number): string {
    if (n === 0) {
      if (!name.trim() || !phone.trim()) return t("errorNamePhone");
      if (!saudiMobile(phone)) return t("errorPhone");
    }
    if (n === 1) {
      if (!city.trim()) return t("errorCity");
      if (!address.trim()) return t("errorAddress");
      if (cityBlocked) return t("onlyCities").replace("{cities}", allowedNames);
      if (shortCode.trim() && !normalizeShortCode(shortCode)) return t("errorShortCode");
    }
    return "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    // steps before the current one are checked again: a reward ticked at payment can limit the city
    for (let n = 0; n <= step && n < 2; n++) {
      const problem = stepError(n);
      if (problem) {
        if (n !== step) goTo(n);
        setError(problem);
        return;
      }
    }
    if (step < 2) return goTo(step + 1);

    setSubmitting(true);

    try {
      // The server re-prices the cart, saves the order and starts the card payment.
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ slug, color, weight, quantity, picks }) => ({ slug, color, weight, quantity, picks })),
          customer: { name: name.trim(), phone: phone.trim(), email: email.trim() },
          city: city.trim(),
          address: address.trim(),
          notes: notes.trim(),
          shortCode: shortCode.trim(),
          code: code.trim(),
          rewards: code.trim() ? [] : rewards,
          location: point ?? undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 409 && data?.error === "already_paid" && data.orderNumber) {
        // This cart was already paid (e.g. the customer closed the tab after paying): show that order.
        router.push(`/order/confirmation?id=${encodeURIComponent(data.orderNumber)}`);
        return;
      }
      if (!res.ok || !data?.redirect?.url) {
        setError(
          data?.error === "not_enough_points" || data?.error === "sign_in_again" || data?.error === "invalid_reward"
            ? t("errorReward")
            : data?.error === "invalid_code"
            ? t("errorCode")
            : data?.error === "code_limit"
            ? t("errorCodeLimit")
            : data?.error === "invalid_cart"
            ? t("errorCartInvalid")
            : data?.error === "invalid_phone"
              ? t("errorPhone")
              : data?.error === "invalid_short_code"
                ? t("errorShortCode")
                : data?.error === "city_not_allowed"
                  ? t("onlyCities").replace("{cities}", allowedNames)
                : t("errorPayment"),
        );
        setSubmitting(false);
        return;
      }

      // Keep the cart until the payment is confirmed; the confirmation page clears it.
      const order: Order = {
        id: data.orderNumber,
        items: [...items],
        customer: { name: name.trim(), phone: phone.trim(), email: email.trim() },
        fulfillment: { type: "delivery", city: city.trim(), address: address.trim() },
        notes: notes.trim() || undefined,
        total: data.total,
        createdAt: new Date().toISOString(),
        status: "pending",
      };
      saveLastOrder(order);

      // Hand the customer over to the gateway's hosted payment page.
      if (data.redirect.method === "GET") {
        // a GET form would drop the page's own ?query, so go to the address as it is
        window.location.assign(data.redirect.url);
        return;
      }
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.redirect.url;
      document.body.appendChild(form);
      form.submit();
    } catch {
      setError(t("errorPayment"));
      setSubmitting(false);
    }
  }

  const chip = (on: boolean) =>
    `rounded-full border px-4 py-2 text-sm ${on ? "border-las-primary bg-las-primary font-semibold text-white" : "border-las-border bg-white text-las-primary hover:border-las-primary"}`;
  const quick = QUICK_CITIES.includes(citySel);
  const showMore = moreCities || Boolean(citySel && !quick);
  // a field is marked only after "next" was pressed with it still empty
  const noCity = error === t("errorCity") && !city.trim();
  const noAddress = error === t("errorAddress") && !address.trim();
  const cityName = (ar: string) => (locale === "en" ? SAUDI_CITIES.find((c) => c.ar === ar)?.en ?? ar : ar);

  return (
    <form ref={top} onSubmit={handleSubmit} className="mx-auto grid max-w-5xl scroll-mt-24 gap-6 lg:grid-cols-[360px_1fr] lg:gap-10">
      <div className="h-fit lg:sticky lg:top-24">
        <h2 className="mb-3 text-lg font-bold text-las-primary">{t("orderSummary")}</h2>
        <ParcelLabel
          name={name}
          phone={phone}
          city={city.trim() ? cityName(city.trim()) : ""}
          address={address}
          count={items.reduce((sum, i) => sum + i.quantity, 0)}
          total={formatPrice(total + deliveryFee(items), locale)}
        />
      </div>

      <div className="space-y-5">
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((key, n) => (
            <li key={key}>
              <button
                type="button"
                disabled={n > step}
                onClick={() => goTo(n)}
                aria-current={n === step ? "step" : undefined}
                className={`w-full border-t-4 pt-2 text-start text-xs sm:text-sm ${n <= step ? "border-las-primary font-bold text-las-primary" : "border-las-border text-las-muted"}`}
              >
                {t(key)}
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("phone")}</span>
              <input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xxxxxxxx" className={BIG} dir="ltr" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("fullName")}</span>
              <input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={BIG} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("email")}</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={BIG} dir="ltr" />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <DeliveryCard names={items.map((i) => i.name)} />
            <div>
              <button
                type="button"
                onClick={useMyLocation}
                disabled={locBusy}
                className="w-full rounded-lg border-2 border-dashed border-las-primary bg-white px-4 py-4 text-sm font-bold text-las-primary hover:bg-las-primary/5 disabled:opacity-60"
              >
                {locBusy ? t("locating") : point ? t("updateLocation") : t("useLocation")}
              </button>
              {point && !locBusy ? (
                <p className={`mt-2 text-sm ${filled ? "text-green-800" : "text-las-accent"}`}>
                  {filled ? `✓ ${t("locationSaved")}` : t("locationNoAddress")}{" "}
                  <button type="button" onClick={() => setPoint(null)} className="underline">
                    {t("removeLocation")}
                  </button>
                </p>
              ) : (
                <p className="mt-1 text-xs text-las-muted">{t("locationCredit")}</p>
              )}
              {locError && <p className="mt-2 text-sm text-red-600">{t("locationFailed")}</p>}
            </div>
            <fieldset className={noCity ? "rounded-lg border border-red-500 p-2" : ""}>
              <legend className="mb-2 text-sm font-medium">{t("city")}</legend>
              <div className="flex flex-wrap gap-2">
                {QUICK_CITIES.map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    aria-pressed={citySel === ar}
                    onClick={() => {
                      setCitySel(ar);
                      setMoreCities(false);
                    }}
                    className={chip(citySel === ar)}
                  >
                    {cityName(ar)}
                  </button>
                ))}
                <button type="button" aria-expanded={showMore} onClick={() => setMoreCities(true)} className={chip(showMore)}>
                  {t("moreCities")}
                </button>
              </div>
            </fieldset>
            {showMore && (
              <select value={quick ? "" : citySel} onChange={(e) => setCitySel(e.target.value)} aria-label={t("selectCity")} className={BIG}>
                <option value="" disabled>
                  {t("selectCity")}
                </option>
                {SAUDI_CITIES.filter((c) => !QUICK_CITIES.includes(c.ar)).map((c) => (
                  <option key={c.ar} value={c.ar}>
                    {locale === "en" ? c.en : c.ar}
                  </option>
                ))}
                <option value={OTHER_CITY}>{t("otherCity")}</option>
              </select>
            )}
            {citySel === OTHER_CITY && (
              <label className="block">
                <span className="mb-1 block text-sm font-medium">{t("otherCityLabel")}</span>
                <input type="text" value={cityOther} onChange={(e) => setCityOther(e.target.value)} maxLength={30} className={BIG} />
              </label>
            )}
            {cityBlocked && (
              <div role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
                {t("onlyCities").replace("{cities}", allowedNames)}
              </div>
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("address")}</span>
              <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} maxLength={150} autoComplete="street-address" placeholder={t("addressHint")} aria-invalid={noAddress} className={noAddress ? `${BIG} !border-red-500` : BIG} />
            </label>
            {showCode || shortCode ? (
              <label className="block">
                <span className="mb-1 block text-sm font-medium">{t("shortCodeLabel")}</span>
                <input type="text" value={shortCode} onChange={(e) => setShortCode(e.target.value.toUpperCase())} maxLength={9} placeholder="RAAA1234" dir="ltr" className={BIG} />
                <span className="mt-1 block text-xs text-las-muted">{t("shortCodeHint")}</span>
              </label>
            ) : (
              <button type="button" onClick={() => setShowCode(true)} className="text-sm text-las-primary underline">
                {t("addShortCode")}
              </button>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-las-border bg-white p-4">
              <h2 className="mb-3 text-base font-bold text-las-primary">{t("priceDetails")}</h2>
              <ul className="mb-3 space-y-2 border-b border-las-border pb-3 text-sm">
                {items.map((item) => (
                  <li key={item.lineId} className="flex justify-between gap-2">
                    <span className="text-las-muted">
                      {item.name}
                      {cartItemOptions(item) ? ` (${cartItemOptions(item)})` : ""} × {item.quantity}
                    </span>
                    <span className="shrink-0 font-medium">{formatPrice(item.price * item.quantity, locale)}</span>
                  </li>
                ))}
              </ul>
              <div className="mb-3 space-y-2">
                <DeliveryRow lines={items} />
              </div>
              <div className="flex justify-between font-bold">
                <span>{t("total")}</span>
                <span>{formatPrice(total + deliveryFee(items), locale)}</span>
              </div>
            </div>

            {account.signedIn && !code.trim() && <RewardPicker balance={account.balance} chosen={rewards} onChange={setRewards} />}

            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("notes")}</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder={t("notesPlaceholder")} className={BIG} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{t("codeLabel")}</span>
              <input type="text" value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} dir="ltr" autoComplete="off" className={BIG} />
              {code.trim() && <span className="mt-1 block text-xs text-las-muted">{t("codeHint")}</span>}
            </label>
            <p className="text-sm text-las-primary">{t("paymentSimulated")}</p>
          </div>
        )}

        {error === t("errorPayment") ? (
          <PaymentDown
            lines={[
              ...items.map((i) => `• ${i.name}${cartItemOptions(i) ? ` (${cartItemOptions(i)})` : ""} × ${i.quantity}`),
              `${t("total")}: ${formatPrice(total + deliveryFee(items), locale)}`,
              name.trim(),
              phone.trim(),
              `${city.trim()} — ${address.trim()}`,
              notes.trim(),
            ].filter(Boolean)}
          />
        ) : (
          error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )
        )}

        <div className="flex gap-3">
          {step > 0 && (
            <button type="button" onClick={() => goTo(step - 1)} className="rounded-lg border border-las-primary px-5 py-3.5 text-sm font-semibold text-las-primary">
              {t("prevStep")}
            </button>
          )}
          <button
            type="submit"
            disabled={submitting || (step > 0 && cityBlocked)}
            className="group relative flex-1 overflow-hidden rounded-lg bg-las-primary px-3 pb-8 pt-3.5 text-sm font-semibold text-white transition active:scale-[0.98] hover:bg-las-primary-hover disabled:opacity-60"
          >
            {step === 0 ? t("nextWhere") : step === 1 ? t("nextPay") : submitting ? t("confirming") : `${t("sendParcel")} · ${formatPrice(total + deliveryFee(items), locale)}`}
            {/* the road: the truck is as far along it as the customer is in the checkout */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-1.5 h-5">
              <span className="absolute inset-x-0 bottom-0 border-b-2 border-dashed border-white/30" />
              <span
                className="absolute bottom-0.5 transition-[inset-inline-start] duration-700 ease-in-out motion-reduce:transition-none"
                style={{ insetInlineStart: submitting ? "calc(100% + 40px)" : `calc(${step * 50}% - ${step * 16}px)` }}
              >
                <svg viewBox="0 0 32 20" className="h-5 w-8 transition-transform group-hover:-translate-y-0.5">
                  {/* drawn facing right; mirrored in Arabic, where it drives to the left (the lettering is not mirrored) */}
                  <g transform={locale === "en" ? undefined : "translate(32 0) scale(-1 1)"}>
                    <rect x="1" y="1" width="19" height="13" rx="1.5" fill="#c08a57" />
                    <path d="M21 5h5.5l4.5 5v4H21z" fill="#fff" />
                    <circle cx="8" cy="16" r="3" fill="#fff" />
                    <circle cx="25" cy="16" r="3" fill="#fff" />
                  </g>
                  <text x={locale === "en" ? 10.5 : 21.5} y="10" textAnchor="middle" fontSize="7" fontWeight="700" fill="#232f52">
                    LAS
                  </text>
                </svg>
              </span>
            </span>
          </button>
        </div>

        {step === 2 && <p className="text-xs leading-relaxed text-las-muted">{t("checkoutFooter")}</p>}
      </div>
    </form>
  );
}

export function CheckoutPageContent() {
  const { t } = useLocale();

  return (
    <div className="bg-las-bg">
      <div className="border-b border-las-border bg-las-bg py-12">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-las-primary">{t("checkoutTitle")}</h1>
          <p className="mt-2 text-sm text-las-muted">{t("checkoutSubtitle")}</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <CheckoutForm />
      </div>
    </div>
  );
}
