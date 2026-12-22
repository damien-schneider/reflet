"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { zodResolver } from "@hookform/resolvers/zod";
import { EnvelopeSimple } from "@phosphor-icons/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { EmailField } from "@/features/auth/components/email-field";
import { BackToSignIn } from "@/features/auth/components/pages/back-to-sign-in";
import { MailboxLink } from "@/features/auth/components/pages/mailbox-link";
import { authErrorMessage } from "@/features/auth/lib/auth-errors";
import type { EmailForm } from "@/features/auth/lib/auth-schemas";
import { emailSchema } from "@/features/auth/lib/auth-schemas";
import { authClient } from "@/lib/auth-client";

const SEND_FAILED =
  "Couldn’t send the link. Check your connection and try again.";

/** Asks for the reset email. Answers why it could not be sent. */
async function requestReset(email: string): Promise<string | null> {
  try {
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/auth/reset-password",
    });
    return error ? authErrorMessage(error, SEND_FAILED) : null;
  } catch {
    return SEND_FAILED;
  }
}

function ResetSent({ email }: { email: string }) {
  return (
    <AuthStatusCard
      actions={
        <>
          <MailboxLink email={email} />
          <Text as="p" className="text-center" size="label" tone="muted">
            Nothing after a minute? Look in your spam folder.
          </Text>
          <BackToSignIn />
        </>
      }
      icon={EnvelopeSimple}
      title="Check your inbox"
    >
      If{" "}
      <Text as="strong" tone="foreground" weight="medium">
        {email}
      </Text>{" "}
      has an account, a link to choose a new password is on its way.
    </AuthStatusCard>
  );
}

export function ForgotPassword() {
  const prefilledEmail = useSearchParams().get("email") ?? "";
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<EmailForm>({
    defaultValues: { email: prefilledEmail },
    resolver: zodResolver(emailSchema),
  });

  const submit = async ({ email }: EmailForm) => {
    const failure = await requestReset(email);
    if (failure) {
      setError("root", { message: failure });
      return;
    }
    setSentTo(email);
  };

  if (sentTo) {
    return <ResetSent email={sentTo} />;
  }

  return (
    <AuthPage>
      <AuthCard>
        <AuthCardHead title="Reset your password">
          Enter your email and we send you a link to choose a new one.
        </AuthCardHead>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <EmailField
            error={errors.email?.message}
            register={register("email")}
          />
          <AuthSubmit error={errors.root?.message} isSubmitting={isSubmitting}>
            {isSubmitting ? "Sending…" : "Send reset link"}
          </AuthSubmit>
          <BackToSignIn />
        </form>
      </AuthCard>
    </AuthPage>
  );
}
