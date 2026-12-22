import { Suspense } from "react";
import { Hero } from "@/components/Hero";
import { LifestyleStrip } from "@/components/LifestyleStrip";
import { StampCard } from "@/components/StampCard";
import { StoreCatalog } from "@/components/StoreCatalog";
import { TruckRoad } from "@/components/TruckRoad";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Suspense fallback={<div className="min-h-[40vh] animate-pulse bg-las-bg" />}>
        <StoreCatalog />
      </Suspense>
      <StampCard />
      <LifestyleStrip />
      <TruckRoad />
    </>
  );
}
