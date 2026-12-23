import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DeadVerificationLink } from "@/features/auth/components/pages/dead-verification-link";
import { authPath, readAuthTrip } from "@/features/auth/lib/auth-trip";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Verify your email",
};

/**
 * Where the link in the email comes back. When it worked they are signed in,
 * and the proxy has taken them on already.
 */
export default async function VerifyEmailPage({
  searchParams,
}: PageProps<"/auth/verify-email">) {
  const query = await searchParams;
  const trip = readAuthTrip(query);
  if (!query.error) {
    redirect(authPath("sign-in", trip));
  }
  return <DeadVerificationLink {...trip} />;
}
