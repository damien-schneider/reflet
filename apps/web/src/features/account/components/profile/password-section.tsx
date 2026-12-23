"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { PasswordForm } from "@/features/account/components/profile/password-form";
import { SetPasswordLink } from "@/features/account/components/profile/set-password-link";
import { useSignInMethods } from "@/features/account/hooks/use-sign-in-methods";
import { SettingsSection } from "@/features/project/components/settings-page";
import { useInlineEditor } from "@/hooks/use-inline-editor";

const DESCRIPTION = {
  loading: undefined,
  password: "At least 8 characters.",
  "social-only":
    "You sign in with Google or GitHub. Add a password to also sign in with your email.",
} as const;

interface PasswordSectionProps {
  /** Open at once, for a link that leads straight to it. */
  defaultOpen: boolean;
  email: string | undefined;
}

export function PasswordSection({ defaultOpen, email }: PasswordSectionProps) {
  const { backRef, close, isEditing, open } = useInlineEditor({
    startsOpen: defaultOpen,
  });
  const methods = useSignInMethods();
  const content = {
    loading: <Skeleton className="h-10 w-40" />,
    password: isEditing ? (
      <PasswordForm onClose={close} />
    ) : (
      <Button
        className="self-start"
        onClick={open}
        ref={backRef}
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
