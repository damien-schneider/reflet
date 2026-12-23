import type { Metadata } from "next";
import { ForgotPassword } from "@/features/auth/components/pages/forgot-password";
import { readAuthTrip } from "@/features/auth/lib/auth-trip";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Reset your password",
};

export default async function ForgotPasswordPage({
  searchParams,
}: PageProps<"/auth/forgot-password">) {
  return <ForgotPassword {...readAuthTrip(await searchParams)} />;
}
