"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { FieldGroup } from "@ctrl-ui/react/ui/field";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PasswordInputField } from "@/features/account/components/profile/password-input-field";
import type { UpdatePasswordForm } from "@/features/account/lib/account-schemas";
import { updatePasswordSchema } from "@/features/account/lib/account-schemas";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const CHANGE_FAILED = "Couldn’t update your password. Try again.";

const NO_PASSWORDS: UpdatePasswordForm = {
  confirmPassword: "",
  currentPassword: "",
  newPassword: "",
};

function useChangePassword(onChanged: () => void) {
  const [isChanging, setIsChanging] = useState(false);

  const changePassword = ({
    currentPassword,
    newPassword,
  }: UpdatePasswordForm) =>
    withPending(setIsChanging, async () => {
      try {
        const { error } = await authClient.changePassword({
          currentPassword,
          newPassword,
        });
        if (error) {
          toast.error(error.message || CHANGE_FAILED);
          return;
        }
        toast.success("Password updated");
        onChanged();
      } catch {
        toast.error(CHANGE_FAILED);
      }
    });

  return { changePassword, isChanging };
}

export function PasswordForm({ onClose }: { onClose: () => void }) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<UpdatePasswordForm>({
    defaultValues: NO_PASSWORDS,
    mode: "onTouched",
    resolver: zodResolver(updatePasswordSchema),
  });
  const { changePassword, isChanging } = useChangePassword(onClose);

  return (
    <form noValidate onSubmit={handleSubmit(changePassword)}>
      <FieldGroup className="max-w-md">
        <PasswordInputField
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          id="currentPassword"
          label="Current password"
          register={register("currentPassword")}
        />
        <PasswordInputField
          autoComplete="new-password"
          error={errors.newPassword?.message}
          id="newPassword"
          label="New password"
          register={register("newPassword")}
        />
        <PasswordInputField
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          id="confirmPassword"
          label="Confirm new password"
          register={register("confirmPassword")}
        />
        <div className="flex items-center gap-2">
          <Button
            disabled={isChanging}
            focusableWhenDisabled
            type="submit"
            variant="solid"
          >
            {isChanging ? <Spinner data-icon="inline-start" size="xs" /> : null}
            {isChanging ? "Updating…" : "Update password"}
          </Button>
          <Button onClick={onClose} type="button" variant="ghost">
            Cancel
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
