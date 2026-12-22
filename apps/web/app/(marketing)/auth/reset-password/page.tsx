import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLoading } from "@/features/auth/components/auth-loading";
import { ResetPassword } from "@/features/auth/components/pages/reset-password";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Choose a new password",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <ResetPassword />
    </Suspense>
  );
}
