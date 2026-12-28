"use client";

import { useEffect, useRef, useState } from "react";

type WholesalePdfProps = {
  src: string;
  title: string;
};

export function WholesalePdf({ src, title }: WholesalePdfProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;

    async function renderPdf() {
      // The "legacy" build also runs on older iPhones and iPads; the default one only runs on very new browsers.
      // public/pdf.worker.min.mjs must be the legacy worker of the same version.
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs?v=legacy";

      const loadingTask = pdfjs.getDocument({ url: src });
      const pdf = await loadingTask.promise;
      if (cancelled || !container) return;

      container.replaceChildren();

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        if (cancelled || !container) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const width = container.clientWidth || baseViewport.width;
        const scale = width / baseViewport.width;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `${title} ${pageNumber}`);
        canvas.className = "mb-4 block h-auto w-full last:mb-0";
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvas, viewport }).promise;
        if (cancelled) return;
        container.appendChild(canvas);
      }
    }

    renderPdf().catch(() => {
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
    };
  }, [src, title]);

  if (failed) {
    // Not an <object> or <iframe>: iOS shows a PDF inside one as a single stretched page.
    return (
      <a href={src} target="_blank" rel="noopener noreferrer" className="block py-10 text-center text-sm font-semibold text-las-primary underline">
        {title} (PDF)
      </a>
    );
  }

  return <div ref={containerRef} className="min-h-[24rem] w-full bg-las-bg" />;
}
