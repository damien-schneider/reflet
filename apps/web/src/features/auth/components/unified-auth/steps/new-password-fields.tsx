"use client";

import { FieldDescription } from "@ctrl-ui/react/ui/field";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";
import { PasswordInputField } from "@/features/account/components/profile/password-input-field";
import type { NewPasswordForm } from "@/features/auth/lib/auth-schemas";
import {
  PASSWORD_LENGTH_HINT,
  PASSWORDS_DIFFER,
  passwordsDiffer,
} from "@/features/auth/lib/auth-schemas";

/** True while the two passwords cannot become the same by typing on. */
export function useMismatch({
  control,
}: Pick<UseFormReturn<NewPasswordForm>, "control">) {
  const [password, confirmPassword] = useWatch({
    control,
    name: ["password", "confirmPassword"],
  });
  return passwordsDiffer({ confirmPassword, password });
}

interface NewPasswordFieldsProps {
  form: UseFormReturn<NewPasswordForm>;
  /** "Password" for a new account, "New password" for a reset. */
  label: string;
}

/** A new password, twice, with what is wrong next to the field it is about. */
export function NewPasswordFields({ form, label }: NewPasswordFieldsProps) {
  const {
    formState: { errors },
    register,
  } = form;
  const isMismatch = useMismatch(form);

  return (
    <>
      <PasswordInputField
        autoComplete="new-password"
        error={errors.password?.message}
        hint={
          errors.password ? null : (
            <FieldDescription>{PASSWORD_LENGTH_HINT}</FieldDescription>
          )
        }
        id="password"
        label={label}
        register={register("password")}
        size="lg"
        testId="password"
      />
      <PasswordInputField
        autoComplete="new-password"
        error={isMismatch ? PASSWORDS_DIFFER : errors.confirmPassword?.message}
        id="confirmPassword"
        label="Confirm password"
        register={register("confirmPassword", { deps: "password" })}
        size="lg"
        testId="confirm-password"
      />
    </>
  );
}
