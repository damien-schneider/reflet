"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { FieldError, FieldGroup } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { UpdateEmailForm } from "@/features/account/account-schemas";
import { updateEmailSchema } from "@/features/account/account-schemas";
import {
  SettingsRow,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const EMAIL_CHANGE_FAILED = "Couldn’t send the confirmation link. Try again.";

interface EmailSectionProps {
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  user: { email?: string | null } | undefined;
}

export function EmailSection({
  user,
  isLoading,
  setIsLoading,
}: EmailSectionProps) {
  const [requestedEmail, setRequestedEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UpdateEmailForm>({
    defaultValues: { newEmail: "" },
    mode: "onTouched",
    resolver: zodResolver(updateEmailSchema),
  });

  const handleUpdateEmail = (data: UpdateEmailForm) =>
    withPending(setIsLoading, async () => {
      setRequestedEmail(null);
      try {
        const { error } = await authClient.changeEmail({
          callbackURL: `${window.location.origin}/dashboard/account`,
          newEmail: data.newEmail,
        });
        if (error) {
          toast.error(error.message || EMAIL_CHANGE_FAILED);
          return;
        }
        setRequestedEmail(data.newEmail);
        reset();
      } catch {
        toast.error(EMAIL_CHANGE_FAILED);
      }
    });

  const currentEmail = user?.email;

  return (
    <SettingsSection
      description={
        currentEmail ? (
          <>
            You sign in with{" "}
            <span className="text-foreground">{currentEmail}</span>.
          </>
        ) : (
          "No email address is linked to this account."
        )
      }
      title="Email"
    >
      <form noValidate onSubmit={handleSubmit(handleUpdateEmail)}>
        <FieldGroup variant="card">
          <SettingsRow htmlFor="newEmail" label="New email">
            <div className="flex w-full flex-col gap-1.5">
              <Input
                aria-invalid={Boolean(errors.newEmail) || undefined}
                autoComplete="email"
                id="newEmail"
                placeholder="new@example.com"
                spellCheck={false}
                type="email"
                {...register("newEmail")}
              />
              <FieldError match={Boolean(errors.newEmail?.message)}>
                {errors.newEmail?.message}
              </FieldError>
            </div>
          </SettingsRow>

          <div className="flex items-center justify-end gap-3">
            <output
              aria-live="polite"
              className="text-body text-muted-foreground me-auto empty:hidden"
            >
              {requestedEmail
                ? `Check ${requestedEmail} for a link to confirm the change.`
                : null}
            </output>
            <Button
              disabled={isLoading}
              tone="primary"
              type="submit"
              variant="solid"
            >
              {isLoading ? "Sending…" : "Change email"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </SettingsSection>
  );
}
