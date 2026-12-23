"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { UserAvatar } from "@/features/account/components/user-avatar";
import type { UpdateProfileForm } from "@/features/account/lib/account-schemas";
import { updateProfileSchema } from "@/features/account/lib/account-schemas";
import { SettingsSection } from "@/features/project/components/settings-page";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const SAVE_FAILED = "Couldn’t save your profile. Try again.";

interface ProfileSectionProps {
  user: { email?: string | null; image?: string | null; name?: string | null };
}

/** Saves the name and the picture, and says how it went. */
function useSaveProfile(onSaved: (saved: UpdateProfileForm) => void) {
  const [isSaving, setIsSaving] = useState(false);

  const save = (values: UpdateProfileForm) =>
    withPending(setIsSaving, async () => {
      try {
        const { error } = await authClient.updateUser({
          image: values.avatarUrl || null,
          name: values.name,
        });
        if (error) {
          toast.error(error.message || SAVE_FAILED);
          return;
        }
        toast.success("Profile saved");
        onSaved(values);
      } catch {
        toast.error(SAVE_FAILED);
      }
    });

  return { isSaving, save };
}

export function ProfileSection({ user }: ProfileSectionProps) {
  const { control, formState, handleSubmit, register, reset } =
    useForm<UpdateProfileForm>({
      defaultValues: { avatarUrl: user.image ?? "", name: user.name ?? "" },
      mode: "onTouched",
      resolver: zodResolver(updateProfileSchema),
    });
  const { isSaving, save } = useSaveProfile(reset);
  const { errors, isDirty } = formState;
  const picture = useWatch({ control, name: "avatarUrl" });
  const name = useWatch({ control, name: "name" });

  return (
    <SettingsSection
      description="What people see beside what you write."
      layout="beside"
      title="Name and picture"
    >
      <form noValidate onSubmit={handleSubmit(save)}>
        <FieldGroup className="max-w-md">
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input
              aria-invalid={Boolean(errors.name) || undefined}
              autoComplete="name"
              id="name"
              {...register("name")}
            />
            {errors.name?.message ? (
              <FieldError match>{errors.name.message}</FieldError>
            ) : null}
          </Field>
          <Field>
            <FieldLabel htmlFor="avatarUrl">Picture</FieldLabel>
            <div className="flex w-full items-center gap-3">
              <UserAvatar user={{ email: user.email, image: picture, name }} />
              <div className="min-w-0 flex-1">
                <Input
                  aria-describedby="avatarUrl-hint"
                  aria-invalid={Boolean(errors.avatarUrl) || undefined}
                  id="avatarUrl"
                  inputMode="url"
                  placeholder="https://example.com/you.jpg"
                  spellCheck={false}
                  type="url"
                  {...register("avatarUrl")}
                />
              </div>
            </div>
            <FieldDescription id="avatarUrl-hint">
              The address of an image. Leave it empty to show your initials.
            </FieldDescription>
            {errors.avatarUrl?.message ? (
              <FieldError match>{errors.avatarUrl.message}</FieldError>
            ) : null}
          </Field>
          <Button
            className="self-start"
            disabled={isSaving || !isDirty}
            focusableWhenDisabled
            type="submit"
            variant="solid"
          >
            {isSaving ? <Spinner data-icon="inline-start" size="xs" /> : null}
            {isSaving ? "Saving…" : "Save changes"}
          </Button>
        </FieldGroup>
      </form>
    </SettingsSection>
  );
}
