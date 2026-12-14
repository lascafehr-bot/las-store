import type { Metadata } from "next";
import { LoginPageContent } from "@/components/LoginPageContent";

export const metadata: Metadata = {
  title: "تسجيل الدخول",
  robots: { index: false },
};

export default function LoginPage() {
  return <LoginPageContent />;
}
