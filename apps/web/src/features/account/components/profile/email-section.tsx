"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { UpdateEmailForm } from "@/features/account/lib/account-schemas";
import { updateEmailSchema } from "@/features/account/lib/account-schemas";
import { SettingsSection } from "@/features/project/components/settings-page";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const CHANGE_FAILED = "Couldn’t send the confirmation link. Try again.";

function useChangeEmail(onSent: () => void) {
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const changeEmail = ({ newEmail }: UpdateEmailForm) =>
    withPending(setIsSending, async () => {
      setSentTo(null);
      try {
        const { error } = await authClient.changeEmail({
          // The page that asked, in the dashboard or in a portal.
          callbackURL: `${window.location.origin}${window.location.pathname}`,
          newEmail,
        });
        if (error) {
          toast.error(error.message || CHANGE_FAILED);
          return;
        }
        setSentTo(newEmail);
        onSent();
      } catch {
        toast.error(CHANGE_FAILED);
      }
    });

  return { changeEmail, isSending, sentTo };
}

export function EmailSection({ email }: { email: string | null | undefined }) {
  const { formState, handleSubmit, register, reset } = useForm<UpdateEmailForm>(
    {
      defaultValues: { newEmail: "" },
      mode: "onTouched",
      resolver: zodResolver(updateEmailSchema),
    }
  );
  const { changeEmail, isSending, sentTo } = useChangeEmail(reset);
  const error = formState.errors.newEmail?.message;

  return (
    <SettingsSection
      description={
        email
          ? `You sign in with ${email}.`
          : "No email address is linked to this account."
      }
      layout="beside"
      title="Email"
    >
      <form noValidate onSubmit={handleSubmit(changeEmail)}>
        <FieldGroup className="max-w-md">
          <Field>
            <FieldLabel htmlFor="newEmail">New email</FieldLabel>
            <Input
              aria-invalid={Boolean(error) || undefined}
              autoComplete="email"
              id="newEmail"
              placeholder="you@example.com"
              spellCheck={false}
              type="email"
              {...register("newEmail")}
            />
            {error ? <FieldError match>{error}</FieldError> : null}
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              disabled={isSending}
              focusableWhenDisabled
              type="submit"
              variant="surface"
            >
              {isSending ? (
                <Spinner data-icon="inline-start" size="xs" />
              ) : null}
              {isSending ? "Sending…" : "Change email"}
            </Button>
            <Text as="p" className="min-w-0 flex-1" role="status" tone="muted">
              {sentTo
                ? `Check ${sentTo} for a link to confirm the change.`
                : null}
            </Text>
          </div>
        </FieldGroup>
      </form>
    </SettingsSection>
  );
}
