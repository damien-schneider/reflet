"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { PasswordInputField } from "@/features/account/components/profile/password-input-field";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { AccountRow } from "@/features/auth/components/unified-auth/steps/account-row";
import type { CredentialsOptions } from "@/features/auth/hooks/use-credentials";
import { useCredentials } from "@/features/auth/hooks/use-credentials";
import type { SignInForm } from "@/features/auth/lib/auth-schemas";
import { signInSchema } from "@/features/auth/lib/auth-schemas";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";
import { authPath } from "@/features/auth/lib/auth-trip";

interface PasswordStepProps extends CredentialsOptions {
  onStartOver: () => void;
}

function ForgotPassword({ email, redirectTo }: AuthTrip) {
  return (
    <ButtonLink
      className="-my-1 -mr-2"
      render={
        <Link href={authPath("forgot-password", { email, redirectTo })} />
      }
      size="xs"
      variant="ghost"
    >
      Forgot password?
    </ButtonLink>
  );
}

/** Step two for someone with an account. */
export function PasswordStep({ onStartOver, ...options }: PasswordStepProps) {
  const { error, signIn } = useCredentials(options);
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setFocus,
  } = useForm<SignInForm>({
    defaultValues: { password: "" },
    resolver: zodResolver(signInSchema),
  });

  useEffect(() => {
    setFocus("password");
  }, [setFocus]);

  const submit = async ({ password }: SignInForm) => {
    await signIn(password);
    setFocus("password", { shouldSelect: true });
  };

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(submit)}
    >
      <AccountRow email={options.email} onStartOver={onStartOver} />
      <PasswordInputField
        action={
          <ForgotPassword
            email={options.email}
            redirectTo={options.redirectTo}
          />
        }
        autoComplete="current-password"
        error={errors.password?.message}
        id="password"
        label="Password"
        register={register("password")}
        size="lg"
        testId="password"
      />
      <AuthSubmit error={error} isSubmitting={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </AuthSubmit>
    </form>
  );
}
