"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { toast } from "@ctrl-ui/react/ui/toast";
import { useEffect, useState } from "react";
import { PasswordSection } from "@/features/account/password-section";
import { SettingsSection } from "@/features/project/components/settings-page";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const SEND_LINK_FAILED = "Couldn’t send the link. Try again.";

type SignInMethods = "loading" | "password" | "social-only";

/** Whether the account can sign in with a password; unknown results fall back to the password form. */
function useSignInMethods(): SignInMethods {
  const [methods, setMethods] = useState<SignInMethods>("loading");

  useEffect(() => {
    let isCurrent = true;
    authClient
      .listAccounts()
      .then(({ data }) => {
        if (!isCurrent) {
          return;
        }
        const isSocialOnly =
          data !== null &&
          data.length > 0 &&
          !data.some((account) => account.providerId === "credential");
        setMethods(isSocialOnly ? "social-only" : "password");
      })
      .catch(() => {
        if (isCurrent) {
          setMethods("password");
        }
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  return methods;
}

function SetPasswordSection({ email }: { email: string | undefined }) {
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const sendLink = async () => {
    if (!email) {
      return;
    }
    await withPending(setIsSending, async () => {
      try {
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/auth/reset-password",
        });
        if (error) {
          toast.error(error.message || SEND_LINK_FAILED);
          return;
        }
        setSentTo(email);
      } catch {
        toast.error(SEND_LINK_FAILED);
      }
    });
  };

  return (
    <SettingsSection
      description="You sign in with Google or GitHub. Add a password to also sign in with your email."
      title="Password"
    >
      <div className="flex flex-col items-start gap-3">
        <Button
          disabled={isSending || !email}
          onClick={sendLink}
          variant="surface"
        >
          {isSending ? "Sending…" : "Email me a link to set a password"}
        </Button>
        <p aria-live="polite" className="text-muted-foreground text-sm">
          {sentTo ? `Check ${sentTo} for a link to set your password.` : ""}
        </p>
      </div>
    </SettingsSection>
  );
}

interface PasswordTabProps {
  email: string | undefined;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export function PasswordTab({
  email,
  isLoading,
  setIsLoading,
}: PasswordTabProps) {
  const methods = useSignInMethods();
  if (methods === "loading") {
    return <Skeleton aria-busy="true" className="h-40 w-full max-w-md" />;
  }
  if (methods === "social-only") {
    return <SetPasswordSection email={email} />;
  }
  return <PasswordSection isLoading={isLoading} setIsLoading={setIsLoading} />;
}
