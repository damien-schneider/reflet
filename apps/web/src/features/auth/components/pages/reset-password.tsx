"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, LinkBreak } from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { BackToSignIn } from "@/features/auth/components/pages/back-to-sign-in";
import {
  NewPasswordFields,
  useMismatch,
} from "@/features/auth/components/unified-auth/steps/new-password-fields";
import { authErrorMessage, isDeadLink } from "@/features/auth/lib/auth-errors";
import type { NewPasswordForm } from "@/features/auth/lib/auth-schemas";
import { newPasswordSchema } from "@/features/auth/lib/auth-schemas";
import { authClient } from "@/lib/auth-client";

const RESET_FAILED =
  "Couldn’t change your password. Check your connection and try again.";

function DeadLink() {
  return (
    <AuthStatusCard
      actions={
        <ButtonLink
          className="w-full"
          render={<Link href="/auth/forgot-password" />}
          size="lg"
          variant="solid"
        >
          Send a new link
        </ButtonLink>
      }
      icon={LinkBreak}
      title="This link no longer works"
      tone="danger"
    >
      It has expired or was already used. Your password has not changed.
    </AuthStatusCard>
  );
}

function PasswordChanged() {
  return (
    <AuthStatusCard
      actions={
        <ButtonLink
          className="w-full"
          render={<Link href="/dashboard" />}
          size="lg"
          variant="solid"
        >
          Sign in
        </ButtonLink>
      }
      icon={CheckCircle}
      title="Password changed"
    >
      Sign in with your new password.
    </AuthStatusCard>
  );
}

function useResetPassword(token: string) {
  const [outcome, setOutcome] = useState<"changed" | "dead" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = async ({ password }: NewPasswordForm) => {
    setError(null);
    try {
      const { error: refusal } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (!refusal) {
        setOutcome("changed");
      } else if (isDeadLink(refusal)) {
        setOutcome("dead");
      } else {
        setError(authErrorMessage(refusal, RESET_FAILED));
      }
    } catch {
      setError(RESET_FAILED);
    }
  };

  return { error, outcome, reset };
}

function NewPassword({ token }: { token: string }) {
  const { error, outcome, reset } = useResetPassword(token);
  const form = useForm<NewPasswordForm>({
    defaultValues: { confirmPassword: "", password: "" },
    resolver: zodResolver(newPasswordSchema),
  });
  const isMismatch = useMismatch(form);
  const { errors, isSubmitting } = form.formState;

  if (outcome) {
    return outcome === "changed" ? <PasswordChanged /> : <DeadLink />;
  }

  return (
    <AuthPage>
      <AuthCard>
        <AuthCardHead title="Choose a new password">
          You use it the next time you sign in.
        </AuthCardHead>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={form.handleSubmit(reset)}
        >
          <NewPasswordFields
            confirmError={errors.confirmPassword?.message}
            control={form.control}
            label="New password"
            passwordError={errors.password?.message}
            register={form.register}
          />
          <AuthSubmit
            error={error}
            isDisabled={isMismatch}
            isSubmitting={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save new password"}
          </AuthSubmit>
          <BackToSignIn />
        </form>
      </AuthCard>
    </AuthPage>
  );
}

export function ResetPassword() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  return searchParams.has("error") || !token ? (
    <DeadLink />
  ) : (
    <NewPassword token={token} />
  );
}
