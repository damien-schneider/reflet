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

interface NewPasswordFieldsProps
  extends Pick<UseFormReturn<NewPasswordForm>, "control" | "register"> {
  /** Messages, not the form: the form keeps its identity when they change, so nothing would render again. */
  confirmError?: string;
  /** "Password" for a new account, "New password" for a reset. */
  label: string;
  passwordError?: string;
}

/** A new password, twice, with what is wrong next to the field it is about. */
export function NewPasswordFields({
  confirmError,
  control,
  label,
  passwordError,
  register,
}: NewPasswordFieldsProps) {
  const isMismatch = useMismatch({ control });

  return (
    <>
      <PasswordInputField
        autoComplete="new-password"
        error={passwordError}
        hint={
          passwordError ? null : (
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
        error={isMismatch ? PASSWORDS_DIFFER : confirmError}
        id="confirmPassword"
        label="Confirm password"
        register={register("confirmPassword", { deps: "password" })}
        size="lg"
        testId="confirm-password"
      />
    </>
  );
}
