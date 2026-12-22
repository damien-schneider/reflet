"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { FieldError, FieldGroup } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, X } from "@phosphor-icons/react";
import Image from "next/image";
import { useForm, useWatch } from "react-hook-form";
import type { UpdateProfileForm } from "@/features/account/account-schemas";
import { updateProfileSchema } from "@/features/account/account-schemas";
import {
  SettingsRow,
  SettingsSection,
} from "@/features/project/components/settings-page";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const PROFILE_UPDATE_FAILED = "Couldn’t save your profile. Try again.";

interface ProfileSectionProps {
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  user:
    | { name?: string | null; email?: string | null; image?: string | null }
    | undefined;
}

export function ProfileSection({
  user,
  isLoading,
  setIsLoading,
}: ProfileSectionProps) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    setValue,
  } = useForm<UpdateProfileForm>({
    defaultValues: { avatarUrl: "", name: user?.name ?? "" },
    mode: "onTouched",
    resolver: zodResolver(updateProfileSchema),
  });

  const avatarUrl = useWatch({ control, name: "avatarUrl" }) ?? "";
  const previewSrc = avatarUrl || user?.image;
  const displayName = user?.name || "Your profile";

  const handleUpdateProfile = (data: UpdateProfileForm) =>
    withPending(setIsLoading, async () => {
      try {
        const { error } = await authClient.updateUser({
          image: data.avatarUrl || undefined,
          name: data.name,
        });
        if (error) {
          toast.error(error.message || PROFILE_UPDATE_FAILED);
          return;
        }
        toast.success("Profile updated");
        reset({ avatarUrl: "", name: data.name });
      } catch {
        toast.error(PROFILE_UPDATE_FAILED);
      }
    });

  return (
    <SettingsSection
      description="Your name and avatar across Reflet."
      title="Profile"
    >
      <div className="flex items-center gap-4">
        {previewSrc ? (
          <Image
            alt="Avatar preview"
            className="size-14 shrink-0 rounded-full object-cover outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            height={56}
            src={previewSrc}
            unoptimized
            width={56}
          />
        ) : (
          <div className="bg-muted flex size-14 shrink-0 items-center justify-center rounded-full">
            <User aria-hidden className="text-muted-foreground size-6" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-label truncate">{displayName}</p>
          {user?.email ? (
            <p
              className="text-caption text-muted-foreground truncate"
              title={user.email}
            >
              {user.email}
            </p>
          ) : null}
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit(handleUpdateProfile)}>
        <FieldGroup variant="card">
          <SettingsRow htmlFor="name" label="Name">
            <div className="flex w-full flex-col gap-1.5">
              <Input
                aria-invalid={Boolean(errors.name) || undefined}
                autoComplete="name"
                id="name"
                {...register("name")}
              />
              <FieldError match={Boolean(errors.name?.message)}>
                {errors.name?.message}
              </FieldError>
            </div>
          </SettingsRow>

          <SettingsRow
            description="Leave empty to keep your current avatar."
            htmlFor="avatarUrl"
            label="Avatar URL"
          >
            <div className="flex w-full flex-col gap-1.5">
              <div className="flex w-full gap-2">
                <Input
                  aria-invalid={Boolean(errors.avatarUrl) || undefined}
                  autoComplete="photo"
                  id="avatarUrl"
                  inputMode="url"
                  placeholder="https://example.com/avatar.jpg"
                  spellCheck={false}
                  type="url"
                  {...register("avatarUrl")}
                />
                {avatarUrl ? (
                  <Button
                    aria-label="Clear avatar URL"
                    iconOnly
                    onClick={() =>
                      setValue("avatarUrl", "", { shouldDirty: true })
                    }
                    type="button"
                    variant="ghost"
                  >
                    <X />
                  </Button>
                ) : null}
              </div>
              <FieldError match={Boolean(errors.avatarUrl?.message)}>
                {errors.avatarUrl?.message}
              </FieldError>
            </div>
          </SettingsRow>

          <div className="flex items-center justify-end">
            <Button
              disabled={isLoading || !isDirty}
              tone="primary"
              type="submit"
              variant="solid"
            >
              {isLoading ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </SettingsSection>
  );
}
