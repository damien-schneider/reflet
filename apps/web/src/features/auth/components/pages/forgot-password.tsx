"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { zodResolver } from "@hookform/resolvers/zod";
import { EnvelopeSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { EmailField } from "@/features/auth/components/email-field";
import { BackToSignIn } from "@/features/auth/components/pages/back-to-sign-in";
import { MailboxLink } from "@/features/auth/components/pages/mailbox-link";
import { sendResetLink } from "@/features/auth/lib/auth-emails";
import type { EmailForm } from "@/features/auth/lib/auth-schemas";
import { emailSchema } from "@/features/auth/lib/auth-schemas";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";

function ResetSent({ email, redirectTo }: AuthTrip & { email: string }) {
  return (
    <AuthStatusCard
      actions={
        <>
          <MailboxLink email={email} />
          <Text as="p" className="text-center" size="label" tone="muted">
            Nothing after a minute? Look in your spam folder.
          </Text>
          <BackToSignIn trip={{ email, redirectTo }} />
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

export function ForgotPassword({
  email: knownEmail = "",
  redirectTo,
}: AuthTrip) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<EmailForm>({
    defaultValues: { email: knownEmail },
    resolver: zodResolver(emailSchema),
  });

  const submit = async ({ email }: EmailForm) => {
    const failure = await sendResetLink({ email, redirectTo });
    if (failure) {
      setError("root", { message: failure });
      return;
    }
    setSentTo(email);
  };

  if (sentTo) {
    return <ResetSent email={sentTo} redirectTo={redirectTo} />;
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
          <BackToSignIn trip={{ email: knownEmail, redirectTo }} />
        </form>
      </AuthCard>
    </AuthPage>
  );
}
