/** The little LAS delivery truck. Drawn facing right; mirrored for Arabic, where it drives to the left (lettering is not mirrored). */
export function Truck({ rtl, body = "#c08a57", cab = "#fff", className = "h-5 w-8" }: { rtl: boolean; body?: string; cab?: string; className?: string }) {
  return (
    <svg viewBox="0 0 32 20" className={className} aria-hidden="true">
      <g transform={rtl ? "translate(32 0) scale(-1 1)" : undefined}>
        <rect x="1" y="1" width="19" height="13" rx="1.5" fill={body} />
        <path d="M21 5h5.5l4.5 5v4H21z" fill={cab} />
        <circle cx="8" cy="16" r="3" fill={cab} />
        <circle cx="25" cy="16" r="3" fill={cab} />
      </g>
      <text x={rtl ? 21.5 : 10.5} y="10" textAnchor="middle" fontSize="7" fontWeight="700" fill="#232f52">
        LAS
      </text>
    </svg>
  );
}
