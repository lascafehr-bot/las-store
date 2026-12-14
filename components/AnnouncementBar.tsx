"use client";

import { useLocale } from "@/components/LocaleProvider";

/**
 * The welcome line above the home page banner: it unfolds from the middle, a small cup steams beside it, the words rise
 * one by one and a soft light passes over it now and then. (The movement is in globals.css.)
 */
export function AnnouncementBar() {
  const { t } = useLocale();
  const words = t("welcomeBar").split(" ");

  return (
    <div className="las-welcome relative flex w-full items-center justify-center gap-3 overflow-hidden bg-las-primary px-4 py-2.5 text-white">
      <Cup />
      <p className="text-sm font-semibold sm:text-base">
        {words.map((word, i) => (
          <span key={`${word}-${i}`}>
            <span className="las-welcome-word" style={{ animationDelay: `${0.45 + i * 0.16}s` }}>
              {word}
            </span>{" "}
          </span>
        ))}
      </p>
      <Cup mirrored />
    </div>
  );
}

function Cup({ mirrored }: { mirrored?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-6 w-6 shrink-0 fill-none stroke-[#d9b99b] stroke-[1.6] ${mirrored ? "-scale-x-100" : ""}`}
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 11h11v4a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 12h1.5a2.5 2.5 0 010 5H16" />
      <path className="las-steam" d="M8.5 8c-1-1.2 1-2 0-3.5" />
      <path className="las-steam" style={{ animationDelay: "0.8s" }} d="M12.5 8c-1-1.2 1-2 0-3.5" />
    </svg>
  );
}
