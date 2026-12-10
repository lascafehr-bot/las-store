"use client";

import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

// The LAS box drawn with CSS 3D. Sizes are in "u", one hundredth of the stage (see --u below), so it fits any screen.
const W = 58; // width
const D = 38; // depth
const H = 14; // wall height
const LID = 30; // lid height
const u = (n: number) => `calc(var(--u) * ${n})`;

const NAVY = "#3d4864";
const KRAFT = "#b98a5e";
const PAPER: CSSProperties = {
  backgroundColor: "#ece2d0",
  backgroundImage:
    "repeating-linear-gradient(35deg, rgba(255,255,255,.55) 0 3px, transparent 3px 11px), repeating-linear-gradient(-50deg, rgba(150,120,85,.22) 0 2px, transparent 2px 13px)",
};

export type BoxItem = {
  key: string;
  /** position on the floor of the box, in u from its middle (x to the right, z towards the front) */
  x: number;
  z: number;
  width: number;
  height: number;
  node: ReactNode;
};

type Box3DProps = {
  items: BoxItem[];
  yaw: number;
  onYaw: (yaw: number) => void;
  label: string;
};

/** A flat side of the box, centred in the middle of the stage and then moved into place. */
function Face({ w, h, transform, style, children }: { w: number; h: number; transform: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div
      className="absolute left-1/2 top-1/2 flex flex-col items-center justify-center overflow-hidden [backface-visibility:hidden]"
      style={{ width: u(w), height: u(h), marginLeft: u(-w / 2), marginTop: u(-h / 2), transform, ...style }}
    >
      {children}
    </div>
  );
}

function Logo({ size, color, tagline }: { size: number; color: string; tagline?: boolean }) {
  return (
    <>
      <span dir="ltr" className="font-bold leading-none tracking-[0.25em]" style={{ color, fontSize: u(size) }}>
        LAS
      </span>
      {tagline && (
        <span dir="ltr" className="leading-none tracking-[0.2em]" style={{ color, fontSize: u(size * 0.32), marginTop: u(1) }}>
          taste your feeling
        </span>
      )}
    </>
  );
}

/** A wall: navy outside, kraft inside. */
function Wall({ w, h, place, logo }: { w: number; h: number; place: string; logo?: boolean }) {
  return (
    <>
      <Face w={w} h={h} transform={place} style={{ background: NAVY, border: "1px solid #2f3850" }}>
        {logo && <Logo size={5} color="#f8f4ec" />}
      </Face>
      <Face w={w} h={h} transform={`${place} rotateY(180deg)`} style={{ background: KRAFT, borderTop: `3px solid ${NAVY}` }} />
    </>
  );
}

export function Box3D({ items, yaw, onYaw, label }: Box3DProps) {
  const [tilt, setTilt] = useState(30);
  const [holding, setHolding] = useState(false);
  const last = useRef({ x: 0, y: 0 });

  function down(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY };
    setHolding(true);
  }

  function move(e: ReactPointerEvent) {
    if (!holding) return;
    onYaw(yaw + (e.clientX - last.current.x) * 0.6);
    // a finger scrolls the page up and down, so only a mouse tilts the box
    if (e.pointerType === "mouse") setTilt((v) => Math.min(60, Math.max(12, v + (e.clientY - last.current.y) * 0.25)));
    last.current = { x: e.clientX, y: e.clientY };
  }

  const turn = holding ? undefined : "transform 0.9s cubic-bezier(.3,.7,.3,1)";

  return (
    <div
      role="img"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => setHolding(false)}
      onPointerCancel={() => setHolding(false)}
      className="relative h-72 w-full touch-pan-y cursor-grab select-none overflow-hidden active:cursor-grabbing sm:h-[min(20rem,37vh)] [container-type:size]"
    >
      <div className="absolute inset-0" style={{ perspective: "1100px", ["--u" as string]: "min(1.08cqw, 1.34cqh)" }}>
        <div
          className="absolute inset-0 [transform-style:preserve-3d]"
          style={{ transform: `translateY(${u(9)}) rotateX(${-tilt}deg) rotateY(${yaw}deg)`, transition: turn }}
        >
          {/* floor: paper inside, navy underneath */}
          <Face w={W} h={D} transform={`translateY(${u(H / 2)}) rotateX(90deg)`} style={PAPER} />
          <Face w={W} h={D} transform={`translateY(${u(H / 2)}) rotateX(-90deg)`} style={{ background: NAVY }} />

          <Wall w={W} h={H} place={`translateZ(${u(D / 2)})`} logo />
          <Wall w={W} h={H} place={`rotateY(180deg) translateZ(${u(D / 2)})`} />
          <Wall w={D} h={H} place={`rotateY(90deg) translateZ(${u(W / 2)})`} logo />
          <Wall w={D} h={H} place={`rotateY(-90deg) translateZ(${u(W / 2)})`} logo />

          {/* the open lid, hinged on the back wall and leaning away */}
          <div
            className="absolute left-1/2 top-1/2 [transform-style:preserve-3d]"
            style={{
              width: u(W),
              height: u(LID),
              marginLeft: u(-W / 2),
              marginTop: u(-LID),
              transformOrigin: "50% 100%",
              transform: `translate3d(0, ${u(-H / 2)}, ${u(-D / 2)}) rotateX(14deg)`,
            }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center [backface-visibility:hidden]" style={{ background: KRAFT, border: `3px solid ${NAVY}` }}>
              <Logo size={6} color="rgba(61,72,100,.75)" tagline />
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center [backface-visibility:hidden]" style={{ background: NAVY, transform: "rotateY(180deg)" }}>
              <Logo size={8} color="#f8f4ec" tagline />
            </div>
          </div>

          {/* what is inside stands on the floor and always turns to face the customer */}
          {items.map((item) => (
            <div
              key={item.key}
              className="absolute left-1/2 top-1/2 flex items-end justify-center"
              style={{
                width: u(item.width),
                height: u(item.height),
                marginLeft: u(-item.width / 2),
                marginTop: u(-item.height),
                transformOrigin: "50% 100%",
                transform: `translate3d(${u(item.x)}, ${u(H / 2 - 1)}, ${u(item.z)}) rotateY(${-yaw}deg) rotateX(${tilt * 0.6}deg)`,
                transition: turn,
              }}
            >
              {item.node}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
