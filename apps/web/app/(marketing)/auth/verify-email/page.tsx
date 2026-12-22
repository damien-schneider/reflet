import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLoading } from "@/features/auth/components/auth-loading";
import { VerifyEmail } from "@/features/auth/components/pages/verify-email";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Verify your email",
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <VerifyEmail />
    </Suspense>
  );
}
