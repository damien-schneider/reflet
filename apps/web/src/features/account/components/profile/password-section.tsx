"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { useState } from "react";
import { PasswordForm } from "@/features/account/components/profile/password-form";
import { SetPasswordLink } from "@/features/account/components/profile/set-password-link";
import { useSignInMethods } from "@/features/account/hooks/use-sign-in-methods";
import { SettingsSection } from "@/features/project/components/settings-page";

const DESCRIPTION = {
  loading: undefined,
  password: "At least 8 characters.",
  "social-only":
    "You sign in with Google or GitHub. Add a password to also sign in with your email.",
} as const;

interface PasswordSectionProps {
  email: string | undefined;
  /** Open at once, for a link that leads straight to it. */
  isOpenAtFirst: boolean;
}

export function PasswordSection({
  email,
  isOpenAtFirst,
}: PasswordSectionProps) {
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);
  const methods = useSignInMethods();
  const content = {
    loading: <Skeleton className="h-10 w-40" />,
    password: isOpen ? (
      <PasswordForm onClose={() => setIsOpen(false)} />
    ) : (
      <Button
        className="self-start"
        onClick={() => setIsOpen(true)}
        variant="surface"
      >
        Change password
      </Button>
    ),
    "social-only": <SetPasswordLink email={email} />,
  };

  return (
    <SettingsSection
      description={DESCRIPTION[methods]}
      layout="beside"
      title="Password"
    >
      {content[methods]}
    </SettingsSection>
  );
}
