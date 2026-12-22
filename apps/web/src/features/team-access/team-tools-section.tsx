"use client";

import { AppWindow } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { EmptyState } from "@/components/state/empty-state";
import {
  AccessDate,
  RevocableAccessList,
} from "@/features/account/components/revocable-access-list";
import { SettingsSection } from "@/features/project/components/settings-page";

export function TeamToolsSection() {
  const accesses = useQuery(api.team_access.tokens.listMine);
  const revoke = useMutation(api.team_access.tokens.revoke);

  return (
    <SettingsSection
      description="Apps where you signed in to the Reflet team tools to record sessions. Each sign-in only works on that app and ends 7 days after you allowed it."
      title="Your apps"
    >
      <RevocableAccessList
        accesses={accesses?.map((access) => ({
          details: (
            <>
              {access.organizationName} · Signed in{" "}
              <AccessDate at={access.createdAt} /> · Expires{" "}
              <AccessDate at={access.expiresAt} />
            </>
          ),
          id: access._id,
          label: access.origin,
        }))}
        empty={
          <EmptyState
            description="Use Sign in with Reflet in your app’s team tools to record sessions there."
            icon={<AppWindow aria-hidden="true" />}
            title="No apps signed in"
          />
        }
        label="Apps you signed in to"
        onRevoke={(tokenId) => revoke({ tokenId })}
      />
    </SettingsSection>
  );
}
