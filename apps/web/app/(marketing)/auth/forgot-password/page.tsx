import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLoading } from "@/features/auth/components/auth-loading";
import { ForgotPassword } from "@/features/auth/components/pages/forgot-password";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Reset your password",
};

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <ForgotPassword />
    </Suspense>
  );
}
