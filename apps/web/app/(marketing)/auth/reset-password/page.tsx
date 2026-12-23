import type { Metadata } from "next";
import { ResetPassword } from "@/features/auth/components/pages/reset-password";
import { readAuthTrip } from "@/features/auth/lib/auth-trip";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Choose a new password",
};

/** The server checks the link in the email first, then adds its token here. */
export default async function ResetPasswordPage({
  searchParams,
}: PageProps<"/auth/reset-password">) {
  const query = await searchParams;
  const token = typeof query.token === "string" ? query.token : undefined;
  return <ResetPassword token={token} trip={readAuthTrip(query)} />;
}
