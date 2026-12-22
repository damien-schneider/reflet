"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, LinkBreak } from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { AuthLoading } from "@/features/auth/components/auth-loading";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { EmailField } from "@/features/auth/components/email-field";
import {
  ResendButton,
  ResendResult,
} from "@/features/auth/components/pages/resend-button";
import { useEmailVerification } from "@/features/auth/hooks/use-email-verification";
import { useResendVerification } from "@/features/auth/hooks/use-resend-verification";
import type { EmailForm } from "@/features/auth/lib/auth-schemas";
import { emailSchema } from "@/features/auth/lib/auth-schemas";
import { authClient } from "@/lib/auth-client";

/** The dead link does not say whose it was, so the address is asked again. */
function NewLinkForm() {
  const { data: session } = authClient.useSession();
  const { isSending, resend, result, secondsLeft } = useResendVerification();
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    values: { email: session?.user.email ?? "" },
  });

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(({ email }) => resend(email))}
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

export function VerifyEmail() {
  const searchParams = useSearchParams();
  const status = useEmailVerification({
    error: searchParams.get("error"),
    token: searchParams.get("token"),
  });

  if (status === "checking") {
    return <AuthLoading label="Verifying your email…" />;
  }
  if (status === "failed") {
    return (
      <AuthStatusCard
        actions={<NewLinkForm />}
        icon={LinkBreak}
        title="This link no longer works"
        tone="danger"
      >
        It has expired or was already used. Enter your email and we send you a
        new one.
      </AuthStatusCard>
    );
  }
  return (
    <AuthStatusCard
      actions={
        <ButtonLink
          className="w-full"
          render={<Link href="/pending-invitations" />}
          size="lg"
          variant="solid"
        >
          Continue to Reflet
        </ButtonLink>
      }
      icon={CheckCircle}
      title="Email verified"
    >
      Your account is ready.
    </AuthStatusCard>
  );
}
