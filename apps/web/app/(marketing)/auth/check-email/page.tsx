import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLoading } from "@/features/auth/components/auth-loading";
import { CheckEmail } from "@/features/auth/components/pages/check-email";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Check your inbox",
};

export default function CheckEmailPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <CheckEmail />
    </Suspense>
  );
}
