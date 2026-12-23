"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { EmailSection } from "@/features/account/components/profile/email-section";
import { PasswordSection } from "@/features/account/components/profile/password-section";
import { ProfileSection } from "@/features/account/components/profile/profile-section";

/** Who you are and how you sign in, in the dashboard and in a portal. */
export function ProfileSettings({
  opensPassword = false,
}: {
  /** For a link that leads straight to the password. */
  opensPassword?: boolean;
}) {
  const user = useQuery(api.auth.queries.getCurrentUser);

  if (!user) {
    return (
      <div aria-busy="true" className="flex max-w-md flex-col gap-4">
        <p className="sr-only" role="status">
          Loading your account…
        </p>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }
  return (
    <>
      <ProfileSection user={user} />
      <EmailSection email={user.email} />
      <PasswordSection
        defaultOpen={opensPassword}
        email={user.email ?? undefined}
      />
    </>
  );
}
