import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";
import { authPath } from "@/features/auth/lib/auth-trip";

export function BackToSignIn({ trip }: { trip: AuthTrip }) {
  return (
    <ButtonLink
      className="self-center"
      render={<Link href={authPath("sign-in", trip)} />}
      size="sm"
      variant="ghost"
    >
      Back to sign in
    </ButtonLink>
  );
}
