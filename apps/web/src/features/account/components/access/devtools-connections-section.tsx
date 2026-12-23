"use client";

import { Plugs } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { EmptyState } from "@/components/state/empty-state";
import {
  AccessDate,
  RevocableAccessList,
} from "@/features/account/components/revocable-access-list";
import { SettingsSection } from "@/features/project/components/settings-page";

export function DevtoolsConnectionsSection() {
  const connections = useQuery(api.devtools.tokens.listMine);
  const revoke = useMutation(api.devtools.tokens.revoke);

  return (
    <SettingsSection
      description="Dev servers you connected from the Reflet devtools panel. Each one can read and add internal requests in its workspace, as you. After 30 days without use a connection ends."
      title="Dev servers"
    >
      <RevocableAccessList
        accesses={connections?.map((connection) => ({
          details: (
            <>
              {connection.organizationName} · Last used{" "}
              <AccessDate at={connection.lastUsedAt} />
            </>
          ),
          id: connection._id,
          label: connection.label,
        }))}
        empty={
          <EmptyState
            description="Open the Reflet devtools panel on your dev server and choose Connect to Reflet at its foot."
            icon={<Plugs aria-hidden="true" />}
            title="No dev servers connected"
          />
        }
        label="Connected dev servers"
        onRevoke={(tokenId) => revoke({ tokenId })}
      />
    </SettingsSection>
  );
}
