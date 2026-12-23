"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, LinkBreak } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AuthCard, AuthCardHead } from "@/features/auth/components/auth-card";
import { AuthPage } from "@/features/auth/components/auth-page";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { BackToSignIn } from "@/features/auth/components/pages/back-to-sign-in";
import { NewPasswordFields } from "@/features/auth/components/unified-auth/steps/new-password-fields";
import { authErrorMessage, isDeadLink } from "@/features/auth/lib/auth-errors";
import type { NewPasswordForm } from "@/features/auth/lib/auth-schemas";
import {
  newPasswordSchema,
  passwordsDiffer,
} from "@/features/auth/lib/auth-schemas";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";
import { authPath } from "@/features/auth/lib/auth-trip";
import { authClient } from "@/lib/auth-client";

const RESET_FAILED =
  "Couldn’t change your password. Check your connection and try again.";

function DeadLink({ trip }: { trip: AuthTrip }) {
  return (
    <AuthStatusCard
      actions={
        <ButtonLink
          className="w-full"
          render={<Link href={authPath("forgot-password", trip)} />}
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

/** Also for somebody still signed in: that page lets them straight through. */
function PasswordChanged({ trip }: { trip: AuthTrip }) {
  return (
    <AuthStatusCard
      actions={
        <ButtonLink
          className="w-full"
          render={<Link href={authPath("sign-in", trip)} />}
          size="lg"
          variant="solid"
        >
          Continue
        </ButtonLink>
      }
      icon={CheckCircle}
      title="Password changed"
    >
      Use the new one the next time you sign in.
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

function NewPassword({ token, trip }: { token: string; trip: AuthTrip }) {
  const { error, outcome, reset } = useResetPassword(token);
  const { control, formState, handleSubmit, register } =
    useForm<NewPasswordForm>({
      defaultValues: { confirmPassword: "", password: "" },
      resolver: zodResolver(newPasswordSchema),
    });
  const [password, confirmPassword] = useWatch({
    control,
    name: ["password", "confirmPassword"],
  });
  const isMismatch = passwordsDiffer({ confirmPassword, password });
  const { errors, isSubmitting } = formState;

  if (outcome === "changed") {
    return <PasswordChanged trip={trip} />;
  }
  if (outcome === "dead") {
    return <DeadLink trip={trip} />;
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
          onSubmit={handleSubmit(reset)}
        >
          <NewPasswordFields
            confirm={register("confirmPassword", { deps: "password" })}
            confirmError={errors.confirmPassword?.message}
            isMismatch={isMismatch}
            label="New password"
            password={register("password")}
            passwordError={errors.password?.message}
          />
          <AuthSubmit
            error={error}
            isDisabled={isMismatch}
            isSubmitting={isSubmitting}
          >
            {isSubmitting ? "Saving…" : "Save new password"}
          </AuthSubmit>
          <BackToSignIn trip={trip} />
        </form>
      </AuthCard>
    </AuthPage>
  );
}

interface ResetPasswordProps {
  /** Missing when the server refused the link in the email. */
  token?: string;
  trip: AuthTrip;
}

export function ResetPassword({ token, trip }: ResetPasswordProps) {
  return token ? (
    <NewPassword token={token} trip={trip} />
  ) : (
    <DeadLink trip={trip} />
  );
}
