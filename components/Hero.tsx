"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Bean } from "@/components/PointsBadge";

// The banner film is upright and small, so it is never stretched: phones show it edge to edge, wider screens show it in
// the middle over a blurred copy of the current frame, with the words beside it.
const VIDEO = "/media/las-banner.mp4?v=1";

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
  const video = useRef<HTMLVideoElement>(null);
  const backdrop = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true; // browsers only start a film by itself when it is silent
    // It starts with the page (the pause button stops it). Some phones refuse in battery saver: then the first touch or
    // scroll anywhere on the page starts it.
    const gestures = ["touchstart", "pointerdown", "keydown", "scroll"] as const;
    const stop = () => gestures.forEach((g) => window.removeEventListener(g, start));
    function start() {
      stop();
      if (v?.paused) v.play().catch(() => undefined);
    }
    v.play().catch(() => gestures.forEach((g) => window.addEventListener(g, start, { passive: true })));

    // the blurred surroundings on wide screens: the current frame, drawn very small a few times a second
    const draw = () => {
      const c = backdrop.current;
      if (c && c.offsetParent !== null && v.readyState >= 2) c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
    };
    const timer = window.setInterval(draw, 100);
    v.addEventListener("loadeddata", draw);
    return () => {
      stop();
      window.clearInterval(timer);
      v.removeEventListener("loadeddata", draw);
    };
  }, []);

  function onTime() {
    const v = video.current;
    if (!v || !v.duration) return;
    let i = 0;
    SCENES.forEach((s, n) => {
      if (v.currentTime >= s.from) i = n;
    });
    setScene(i);
    setProgress(v.currentTime / v.duration);
  }

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
  }

  const words = SCENES[scene][en ? "en" : "ar"];
  const heading = en ? "From our roastery to your door" : "من محمصتنا إلى بابك";
  const shop = en ? "Shop now" : "تسوّق الآن";
  const button = "inline-block rounded-full bg-las-accent px-7 py-3 text-sm font-bold text-white hover:bg-las-accent-hover";

  return (
    <section className="relative w-full overflow-hidden bg-[#2a1d14]">
      <canvas ref={backdrop} width={46} height={83} aria-hidden="true" className="absolute inset-0 hidden h-full w-full scale-125 object-cover opacity-70 blur-2xl md:block" />

      {/* the welcome: a frosted-glass label that drops in over the film */}
      <p className="las-hello pointer-events-none absolute left-1/2 top-3 z-10 flex w-max max-w-[76%] items-center gap-2 rounded-full border border-white/30 bg-white/15 py-1.5 pe-4 ps-2 text-xs font-bold text-white shadow-lg backdrop-blur-md md:top-5 md:text-sm">
        <Bean />
        {t("welcomeBar")}
      </p>

      <div className="relative mx-auto grid max-w-6xl md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-8 md:px-6 md:py-6">
        <div className="hidden text-white md:block">
          <p className="text-3xl font-extrabold leading-snug drop-shadow lg:text-4xl">{heading}</p>
          <Link href="/#products" className={`mt-6 ${button}`}>
            {shop}
          </Link>
        </div>

        <div className="relative aspect-[4/5] w-full md:aspect-[9/16] md:h-[min(76vh,640px)] md:w-auto md:overflow-hidden md:rounded-3xl md:shadow-2xl">
          <video
            ref={video}
            src={VIDEO}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-label={en ? "Inside LAS roastery" : "داخل محمصة لاس"}
            onTimeUpdate={onTime}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="h-full w-full object-cover"
          />
          {/* phones: the words and the button sit on the film */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pb-5 pt-16 text-center text-white md:hidden">
            <p key={scene} className="las-scene text-2xl font-extrabold">{words}</p>
            <Link href="/#products" className={`pointer-events-auto mt-3 ${button}`}>
              {shop}
            </Link>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? (en ? "Pause the film" : "إيقاف الفيديو") : en ? "Play the film" : "تشغيل الفيديو"}
            className="absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d={playing ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5l11 7-11 7z"} />
            </svg>
          </button>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25" aria-hidden="true">
            <div className="h-full bg-[#c99a5b]" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>

        <div className="hidden text-white md:block">
          <p key={scene} className="las-scene text-3xl font-extrabold drop-shadow lg:text-4xl">{words}</p>
        </div>
      </div>
    </section>
  );
}
