import type { Metadata } from "next";
import { SignIn } from "@/features/auth/components/pages/sign-in";
import { socialFailure } from "@/features/auth/lib/auth-errors";
import { readAuthTrip } from "@/features/auth/lib/auth-trip";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Sign in",
};

/** Google and GitHub send people back here with an `error` when it did not work. */
export default async function SignInPage({
  searchParams,
}: PageProps<"/auth/sign-in">) {
  const query = await searchParams;
  return (
    <SignIn
      {...readAuthTrip(query)}
      notice={query.error ? socialFailure(query.error) : undefined}
    />
  );
}
