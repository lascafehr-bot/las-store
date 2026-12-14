"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Bean } from "@/components/PointsBadge";

// The banner film is upright and small. Phones show it edge to edge; wider screens fill their width with three moments of
// it side by side, so it is never stretched into a blurry strip.
const VIDEO = "/media/las-banner.mp4?v=1";

// The film ends with a dark, blurred logo card: the banner goes back to the start before it (this file only).
const END = 31.8;

// The words that follow the film: each starts at this second (they belong to the scenes of this particular file).
const SCENES = [
  { from: 0, ar: "نحمّص قهوتنا", en: "We roast our coffee" },
  { from: 4.5, ar: "من محاصيل مختارة", en: "From selected origins" },
  { from: 9, ar: "ونحفظ نكهتها", en: "And keep its flavour" },
  { from: 17, ar: "محصول على ذوقك", en: "A coffee to your taste" },
  { from: 21, ar: "اطلب من متجرنا", en: "Order from our store" },
  { from: 26.2, ar: "ونجهّز طلبك", en: "And we pack your order" },
  { from: 28.3, ar: "تذوّق شعورك", en: "Taste your feeling" },
];

export function Hero() {
  const { locale, t } = useLocale();
  const en = locale === "en";
  const [scene, setScene] = useState(0);
  // the two side panels are only loaded on screens wide enough to show them
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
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
      <div dir="ltr" className="flex aspect-[4/5] w-full md:aspect-auto md:h-[min(80vh,720px)]">
        {wide && <Film key="left" from={9} />}
        <Film key="middle" from={0} onTime={onTime} />
        {wide && <Film key="right" from={20} />}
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

/**
 * One panel of the film, starting at its own second. It is meant to read as a moving banner, not a player: it starts with
 * the page and has no controls.
 */
function Film({ from, onTime }: { from: number; onTime?: (seconds: number) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  // Until the film is really running it is invisible over a still of the same moment, so a phone or browser that refuses
  // to start it never draws its own play button.
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true; // browsers only start a film by itself when it is silent
    const seek = () => {
      v.currentTime = from;
    };
    if (from) {
      if (v.readyState >= 1) seek();
      else v.addEventListener("loadedmetadata", seek, { once: true });
    }
    // Some phones refuse to start by themselves in battery saver: then the first touch or scroll on the page starts it.
    const gestures = ["touchstart", "pointerdown", "keydown", "scroll"] as const;
    const stop = () => gestures.forEach((g) => window.removeEventListener(g, start));
    function start() {
      stop();
      if (v?.paused) v.play().catch(() => undefined);
    }
    v.play().catch(() => gestures.forEach((g) => window.addEventListener(g, start, { passive: true })));
    return () => {
      stop();
      v.removeEventListener("loadedmetadata", seek);
    };
  }, [from]);

  return (
    <div className="relative h-full min-w-0 flex-1 bg-cover bg-center" style={{ backgroundImage: `url(/media/banner-${from}.jpg)` }}>
      <video
        ref={video}
        src={VIDEO}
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
          if (v.currentTime >= END) v.currentTime = 0;
          onTime?.(v.currentTime);
        }}
        className={`pointer-events-none h-full w-full object-cover ${running ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
