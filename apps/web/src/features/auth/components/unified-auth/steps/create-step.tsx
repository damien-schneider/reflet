"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { useForm, useWatch } from "react-hook-form";
import { AuthSubmit } from "@/features/auth/components/auth-submit";
import { AccountRow } from "@/features/auth/components/unified-auth/steps/account-row";
import { NewPasswordFields } from "@/features/auth/components/unified-auth/steps/new-password-fields";
import type { CredentialsOptions } from "@/features/auth/hooks/use-credentials";
import { useCredentials } from "@/features/auth/hooks/use-credentials";
import type { NewAccountForm } from "@/features/auth/lib/auth-schemas";
import {
  newAccountSchema,
  passwordsDiffer,
} from "@/features/auth/lib/auth-schemas";

/** Never filled in for them: a guess from the address would end up in public. */
function NameField({
  error,
  register,
}: {
  error?: string;
  register: UseFormRegisterReturn;
}) {
  return (
    <Field invalid={Boolean(error)}>
      <FieldLabel htmlFor="name">Your name</FieldLabel>
      <Input
        autoComplete="name"
        data-testid="name-input"
        id="name"
        size="lg"
        {...register}
      />
      {error ? (
        <FieldError match>{error}</FieldError>
      ) : (
        <FieldDescription>
          Other people see it next to what you write.
        </FieldDescription>
      )}
    </Field>
  );
}

interface CreateStepProps extends CredentialsOptions {
  onStartOver: () => void;
}

/** Step two for someone new. */
export function CreateStep({ onStartOver, ...options }: CreateStepProps) {
  const { createAccount, error } = useCredentials(options);
  const form = useForm<NewAccountForm>({
    defaultValues: { confirmPassword: "", name: "", password: "" },
    resolver: zodResolver(newAccountSchema),
  });
  const [password, confirmPassword] = useWatch({
    control: form.control,
    name: ["password", "confirmPassword"],
  });
  const isMismatch = passwordsDiffer({ confirmPassword, password });
  const { errors, isSubmitting } = form.formState;
  const { register, setFocus } = form;

  useEffect(() => {
    setFocus("name");
  }, [setFocus]);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={form.handleSubmit(createAccount)}
    >
      <AccountRow email={options.email} onStartOver={onStartOver} />
      <NameField error={errors.name?.message} register={register("name")} />
      <NewPasswordFields
        confirm={register("confirmPassword", { deps: "password" })}
        confirmError={errors.confirmPassword?.message}
        isMismatch={isMismatch}
        label="Password"
        password={register("password")}
        passwordError={errors.password?.message}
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
