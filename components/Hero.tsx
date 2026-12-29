"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Bean } from "@/components/PointsBadge";

// The banner film comes in two cuts of the same scenes: upright (4:5) for phones and wide (12:5) for screens held
// sideways, such as laptops.
const WIDE_SCREEN = "(min-width: 768px) and (orientation: landscape)";
const TALL = { video: "/media/las-banner.mp4?v=3", still: "/media/banner-tall.jpg?v=3" };
const WIDE = { video: "/media/las-banner-wide.mp4?v=3", still: "/media/banner-wide.jpg?v=3" };

// The words that follow the film: each starts at this second (they belong to the scenes of this particular film).
const SCENES = [
  { from: 0, ar: "أهلاً بكم في محمصتنا", en: "Welcome to our roastery" },
  { from: 2, ar: "من محاصيل مختارة", en: "From selected origins" },
  { from: 4, ar: "نحمّص قهوتنا", en: "We roast our coffee" },
  { from: 12, ar: "ونحفظ نكهتها", en: "And keep its flavour" },
  { from: 16, ar: "محصول على ذوقك", en: "A coffee to your taste" },
  { from: 18, ar: "اطلب من متجرنا", en: "Order from our store" },
];

export function Hero() {
  const { locale, t } = useLocale();
  const en = locale === "en";
  const [scene, setScene] = useState(0);
  // unknown until the page is on a screen, so a laptop never downloads the phone film first
  const [wide, setWide] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia(WIDE_SCREEN);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  function onTime(seconds: number) {
    let i = 0;
    SCENES.forEach((s, n) => {
      if (seconds >= s.from) i = n;
    });
    setScene(i);
  }

  const words = SCENES[scene][en ? "en" : "ar"];

  return (
    <section className="relative w-full overflow-hidden bg-[#2a1d14]" aria-label={en ? "Inside LAS roastery" : "داخل محمصة لاس"}>
      <div className="relative aspect-[4/5] max-h-[85vh] w-full overflow-hidden [@media(min-width:768px)_and_(orientation:landscape)]:aspect-[12/5]">
        {/* the first frame, shown until the film is running */}
        <picture>
          <source media={WIDE_SCREEN} srcSet={WIDE.still} />
          <img src={TALL.still} alt="" className="absolute inset-0 h-full w-full scale-[1.02] object-cover" />
        </picture>
        {wide !== null && <Film key={wide ? "wide" : "tall"} src={(wide ? WIDE : TALL).video} onTime={onTime} />}
      </div>

      {/* the welcome: a frosted-glass label that drops in over the film */}
      <p className="las-hello pointer-events-none absolute left-1/2 top-3 z-10 flex w-max max-w-[92%] items-center gap-2 rounded-full border border-white/30 bg-white/15 py-1.5 pe-4 ps-2 text-xs font-bold text-white shadow-lg backdrop-blur-md md:top-5 md:text-sm">
        <Bean />
        {t("welcomeBar")}
      </p>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-4 pb-5 pt-20 text-center text-white md:pb-8">
        <p className="hidden text-sm font-bold opacity-85 md:block">{en ? "From our roastery to your door" : "من محمصتنا إلى بابك"}</p>
        <p key={scene} className="las-scene text-2xl font-extrabold drop-shadow md:mt-1 md:text-4xl">
          {words}
        </p>
        <Link href="/#products" className="pointer-events-auto mt-3 inline-block rounded-full bg-las-accent px-7 py-3 text-sm font-bold text-white hover:bg-las-accent-hover">
          {en ? "Shop now" : "تسوّق الآن"}
        </Link>
      </div>
    </section>
  );
}

/** It is meant to read as a moving banner, not a player: it starts with the page and has no controls. */
function Film({ src, onTime }: { src: string; onTime: (seconds: number) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  // Until the film is really running it is invisible over the still, so a phone or browser that refuses to start it
  // never draws its own play button.
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true; // browsers only start a film by itself when it is silent
    // Some phones refuse to start by themselves in battery saver: then the first touch or scroll on the page starts it.
    const gestures = ["touchstart", "pointerdown", "keydown", "scroll"] as const;
    const stop = () => gestures.forEach((g) => window.removeEventListener(g, start));
    function start() {
      stop();
      if (v?.paused) v.play().catch(() => undefined);
    }
    v.play().catch(() => gestures.forEach((g) => window.addEventListener(g, start, { passive: true })));
    return stop;
  }, []);

  return (
    <video
      ref={video}
      src={src}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      tabIndex={-1}
      aria-hidden="true"
      onPlaying={() => setRunning(true)}
      onPause={() => setRunning(false)}
      onTimeUpdate={(e) => {
        const v = e.currentTarget;
        if (!v.paused) setRunning(true);
        onTime(v.currentTime);
      }}
      className={`pointer-events-none absolute inset-0 h-full w-full scale-[1.02] object-cover ${running ? "opacity-100" : "opacity-0"}`}
    />
  );
}
