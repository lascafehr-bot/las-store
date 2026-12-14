import { Suspense } from "react";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Hero } from "@/components/Hero";
import { LifestyleStrip } from "@/components/LifestyleStrip";
import { StoreCatalog } from "@/components/StoreCatalog";

export default function HomePage() {
  return (
    <>
      <AnnouncementBar />
      <Hero />
      <Suspense fallback={<div className="min-h-[40vh] animate-pulse bg-las-bg" />}>
        <StoreCatalog />
      </Suspense>
      <LifestyleStrip />
    </>
  );
}
