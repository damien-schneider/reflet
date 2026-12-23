"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LinkBreak } from "@phosphor-icons/react";
import { useForm } from "react-hook-form";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { EmailField } from "@/features/auth/components/email-field";
import { BackToSignIn } from "@/features/auth/components/pages/back-to-sign-in";
import {
  ResendButton,
  ResendResult,
} from "@/features/auth/components/pages/resend-button";
import { useResendVerification } from "@/features/auth/hooks/use-resend-verification";
import type { EmailForm } from "@/features/auth/lib/auth-schemas";
import { emailSchema } from "@/features/auth/lib/auth-schemas";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";

function NewLinkForm({ email = "", redirectTo }: AuthTrip) {
  const { isSending, resend, result, secondsLeft } =
    useResendVerification(redirectTo);
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<EmailForm>({
    defaultValues: { email },
    resolver: zodResolver(emailSchema),
  });

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit((form) => resend(form.email))}
    >
      <EmailField error={errors.email?.message} register={register("email")} />
      <ResendButton
        isSending={isSending}
        secondsLeft={secondsLeft}
        variant="solid"
      />
      <ResendResult result={result} />
    </form>
  );
}

/** Where a link from an email ends when it does not work anymore. */
export function DeadVerificationLink(trip: AuthTrip) {
  return (
    <AuthStatusCard
      actions={
        <>
          <NewLinkForm {...trip} />
          <BackToSignIn trip={trip} />
        </>
      }
      icon={LinkBreak}
      title="This link no longer works"
      tone="danger"
    >
      Links in our emails work for an hour. We can send you a new one.
    </AuthStatusCard>
  );
}
