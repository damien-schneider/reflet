"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { AccountRow } from "@/features/auth/components/unified-auth/steps/account-row";
import {
  NewPasswordFields,
  useMismatch,
} from "@/features/auth/components/unified-auth/steps/new-password-fields";
import type { CredentialsOptions } from "@/features/auth/hooks/use-credentials";
import { useCredentials } from "@/features/auth/hooks/use-credentials";
import type { NewPasswordForm } from "@/features/auth/lib/auth-schemas";
import { newPasswordSchema } from "@/features/auth/lib/auth-schemas";

interface CreateStepProps extends CredentialsOptions {
  onStartOver: () => void;
}

/** Step two for someone new. */
export function CreateStep({ onStartOver, ...options }: CreateStepProps) {
  const { createAccount, error } = useCredentials(options);
  const form = useForm<NewPasswordForm>({
    defaultValues: { confirmPassword: "", password: "" },
    resolver: zodResolver(newPasswordSchema),
  });
  const isMismatch = useMismatch(form);
  const { errors, isSubmitting } = form.formState;
  const { setFocus } = form;

  useEffect(() => {
    setFocus("password");
  }, [setFocus]);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={form.handleSubmit(({ password }) => createAccount(password))}
    >
      <AccountRow email={options.email} onStartOver={onStartOver} />
      <NewPasswordFields
        confirmError={errors.confirmPassword?.message}
        control={form.control}
        label="Password"
        passwordError={errors.password?.message}
        register={form.register}
      />
      <AuthSubmit
        error={error}
        isDisabled={isMismatch}
        isSubmitting={isSubmitting}
      >
        {isSubmitting ? "Creating account…" : "Create account"}
      </AuthSubmit>
    </form>
  );
}
