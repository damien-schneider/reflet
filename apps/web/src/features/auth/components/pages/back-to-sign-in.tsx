import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";

export function BackToSignIn() {
  return (
    <ButtonLink
      className="self-center"
      render={<Link href="/dashboard" />}
      size="sm"
      variant="ghost"
    >
      Back to sign in
    </ButtonLink>
  );
}
