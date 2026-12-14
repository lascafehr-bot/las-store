import type { Metadata } from "next";
import { RewardsPageContent } from "@/components/RewardsPageContent";

export const metadata: Metadata = {
  title: "نقاطي — مكافآت لاس",
  robots: { index: false },
};

export default function RewardsPage() {
  return <RewardsPageContent />;
}
