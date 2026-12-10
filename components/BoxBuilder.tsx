"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Box3D, type BoxItem } from "@/components/Box3D";
import { useLocale } from "@/components/LocaleProvider";
import { getProductName } from "@/lib/i18n";
import { getProductBySlug } from "@/lib/products";

export type BoxSlot = "quarter" | "eighth";
export type BoxPicks = Record<BoxSlot, string>;

type BoxBuilderProps = {
  bundle: Record<BoxSlot, string[]>;
  picks: BoxPicks;
  onPick: (slot: BoxSlot, slug: string) => void;
  onAdd: () => void;
  added: boolean;
};

type Drag = { slot: BoxSlot; slug: string; startX: number; startY: number; x: number; y: number; moved: boolean };

const SLOTS: BoxSlot[] = ["quarter", "eighth"];
const cutout = (slug: string) => `/products/${slug}/cutout.webp`;

/** "Build your box": the coffees sit on top; the customer drags one into the box (or taps it). */
export function BoxBuilder({ bundle, picks, onPick, onAdd, added }: BoxBuilderProps) {
  const { locale, t } = useLocale();
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Partial<Record<BoxSlot, HTMLElement | null>>>({});
  const complete = Boolean(picks.quarter && picks.eighth);
  const [yaw, setYaw] = useState(-18);

  // a full turn to show off the box once both coffees are in
  const wasComplete = useRef(false);
  useEffect(() => {
    if (complete && !wasComplete.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setYaw((v) => v + 360);
    wasComplete.current = complete;
  }, [complete]);

  const nameOf = (slug: string) => {
    const p = getProductBySlug(slug);
    return p ? getProductName(p, locale) : "";
  };

  const isOverBox = (x: number, y: number) => {
    const r = boxRef.current?.getBoundingClientRect();
    return Boolean(r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
  };

  /** The tapped photo flies from the shelf to its place in the box. */
  function fly(slot: BoxSlot, slug: string, from: HTMLElement) {
    const target = slotRefs.current[slot];
    if (!target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onPick(slot, slug);
    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const ghost = document.createElement("img");
    ghost.src = cutout(slug);
    ghost.alt = "";
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${a.left}px`,
      top: `${a.top}px`,
      width: `${a.width}px`,
      height: `${a.height}px`,
      objectFit: "contain",
      pointerEvents: "none",
      zIndex: "60",
    });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const done = () => {
      ghost.remove();
      onPick(slot, slug);
    };
    ghost
      .animate(
        [
          { transform: "translate(0, 0) scale(1)" },
          { transform: `translate(${dx / 2}px, ${Math.min(0, dy) / 2 - 40}px) scale(1.25)`, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy}px) scale(1.4)` },
        ],
        { duration: 520, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" },
      )
      .finished.then(done, done);
  }

  function down(e: ReactPointerEvent<HTMLButtonElement>, slot: BoxSlot, slug: string) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ slot, slug, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, moved: false });
  }

  function move(e: ReactPointerEvent) {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved });
    setOver(moved && isOverBox(e.clientX, e.clientY));
  }

  function up(e: ReactPointerEvent<HTMLButtonElement>) {
    if (!drag) return;
    if (!drag.moved) fly(drag.slot, drag.slug, e.currentTarget.querySelector("img") ?? e.currentTarget);
    else if (isOverBox(e.clientX, e.clientY)) onPick(drag.slot, drag.slug);
    cancel();
  }

  function cancel() {
    setDrag(null);
    setOver(false);
  }

  /* eslint-disable @next/next/no-img-element */
  const picture = (src: string, alt: string) => <img src={src} alt={alt} draggable={false} className="h-full w-full object-contain object-bottom drop-shadow-lg" />;
  const coffee = (slot: BoxSlot, x: number, z: number, width: number, height: number): BoxItem => ({
    key: slot,
    x,
    z,
    width,
    height,
    node: (
      <div
        ref={(el) => {
          slotRefs.current[slot] = el;
        }}
        className={`flex h-full w-full items-end justify-center ${picks[slot] ? "" : "rounded-lg border-2 border-dashed border-las-primary/50 bg-white/60"}`}
      >
        {picks[slot] ? (
          picture(cutout(picks[slot]), nameOf(picks[slot]))
        ) : (
          <span className="self-center px-1 text-center text-[11px] font-bold text-las-primary sm:text-xs">{t(slot === "quarter" ? "boxDropQuarter" : "boxDropEighth")}</span>
        )}
      </div>
    ),
  });
  const items: BoxItem[] = [
    coffee("quarter", -12, 2, 28, 30),
    coffee("eighth", 15, 7, 22, 22),
    { key: "glass", x: 20, z: -11, width: 10, height: 19, node: picture("/products/las-box/cut-glass.webp", "") },
    { key: "cups", x: 7, z: -12, width: 11, height: 16, node: picture("/products/las-box/cut-cups.webp", "") },
  ];
  /* eslint-enable @next/next/no-img-element */

  return (
    <div className="mx-auto w-full max-w-xl select-none space-y-3">
      <p className="text-center text-sm font-semibold text-las-primary">{t("boxHowTo")}</p>

      {SLOTS.map((slot) => (
        <div key={slot}>
          <p className="mb-1 text-xs font-bold text-las-accent">{t(slot === "quarter" ? "pickQuarter" : "pickEighth")}</p>
          <div className="grid grid-cols-4 gap-2">
            {bundle[slot].map((slug) => {
              const on = picks[slot] === slug;
              return (
                <button
                  key={slug}
                  type="button"
                  aria-pressed={on}
                  onPointerDown={(e) => down(e, slot, slug)}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={cancel}
                  // keyboard users (a click that no pointer made)
                  onClick={(e) => e.detail === 0 && onPick(slot, slug)}
                  className={`flex touch-none cursor-grab flex-col items-center rounded-lg border p-1 active:cursor-grabbing ${
                    on ? "border-las-primary bg-white/70" : "border-transparent hover:border-las-border"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cutout(slug)} alt="" draggable={false} className={`h-16 w-full object-contain sm:h-[min(6rem,9vh)] ${on ? "opacity-40" : ""}`} />
                  <span className="mt-1 line-clamp-3 text-center text-[10px] leading-tight text-las-primary sm:text-xs">{nameOf(slug)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div ref={boxRef} className={`rounded-xl transition-shadow ${over ? "ring-4 ring-las-accent" : ""}`}>
        <Box3D items={items} yaw={yaw} onYaw={setYaw} label="LAS Box 360°" />
        <div className="flex items-center justify-center gap-3 text-xs font-semibold text-las-primary">
          <button type="button" onClick={() => setYaw((v) => v - 90)} aria-label={t("boxTurnLeft")} className="h-9 w-9 rounded-full border border-las-border text-lg">
            ‹
          </button>
          <span>{t("boxTurn")}</span>
          <button type="button" onClick={() => setYaw((v) => v + 90)} aria-label={t("boxTurnRight")} className="h-9 w-9 rounded-full border border-las-border text-lg">
            ›
          </button>
        </div>
        {(picks.quarter || picks.eighth) && (
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {SLOTS.filter((slot) => picks[slot]).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => onPick(slot, "")}
                aria-label={`${t("boxRemove")}: ${nameOf(picks[slot])}`}
                className="flex items-center gap-1 rounded-full border border-las-primary px-3 py-1 text-[11px] text-las-primary"
              >
                {nameOf(picks[slot])} <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 text-center text-[11px] text-las-muted sm:text-xs">{t("boxInside")}</p>
      </div>

      {complete && (
        <button type="button" onClick={onAdd} className="w-full rounded-full bg-las-primary px-6 py-3 text-sm font-bold text-white hover:bg-las-primary-hover">
          {added ? t("addedToCart") : t("boxAdd")}
        </button>
      )}

      {drag?.moved && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cutout(drag.slug)}
          alt=""
          className="pointer-events-none fixed z-[60] h-28 w-28 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-2xl sm:h-36 sm:w-36"
          style={{ left: drag.x, top: drag.y }}
        />
      )}
    </div>
  );
}
