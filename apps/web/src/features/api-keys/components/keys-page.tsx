"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight, Key, Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { SecretOnceCard } from "@/components/developer/secret-once-card";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { EmptyState } from "@/components/state/empty-state";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import {
  KEY_COLUMNS,
  KEY_GRID,
} from "@/features/api-keys/components/key-columns";
import { KeyExplainer } from "@/features/api-keys/components/key-explainer";
import { KeyRow } from "@/features/api-keys/components/key-row";
import { NewKeyDialog } from "@/features/api-keys/components/new-key-dialog";
import type { KeyActions } from "@/features/api-keys/hooks/use-keys";
import { useKeys } from "@/features/api-keys/hooks/use-keys";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";

const SUMMARY =
  "Use a public key in the widget or SDK, and the secret key only on your server.";

function KeyList({
  actions,
  keys,
  onCreate,
}: {
  actions: KeyActions;
  keys: readonly WorkspaceKey[] | undefined;
  onCreate: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (!keys) {
    return <ListSkeleton label="Loading keys" shape="table" />;
  }
  if (keys.length === 0) {
    return (
      <EmptyState
        action={
          <Button onClick={onCreate} variant="solid">
            Create your first key
          </Button>
        }
        description="The widget, the SDK and your server each need one to talk to this workspace."
        icon={<Key aria-hidden="true" />}
        title="No keys yet"
      />
    );
  }
  return (
    <RowCard head={{ columns: KEY_COLUMNS, gridClass: KEY_GRID }} label="Keys">
      {keys.map((apiKey) => (
        <KeyRow
          actions={actions}
          apiKey={apiKey}
          isOpen={openId === apiKey.apiKeyId}
          key={apiKey.apiKeyId}
          onOpenChange={(isOpen) => setOpenId(isOpen ? apiKey.apiKeyId : null)}
        />
      ))}
    </RowCard>
  );
}

/** Shown once, until it is saved or its key is gone, whoever deleted it. */
function FreshSecretCard({
  actions: { dismissSecret, freshSecret },
  keys,
}: {
  actions: KeyActions;
  keys: readonly WorkspaceKey[] | undefined;
}) {
  const isListed = keys?.some(
    ({ apiKeyId }) => apiKeyId === freshSecret?.apiKeyId
  );
  if (!(freshSecret && isListed)) {
    return null;
  }
  return (
    <SecretOnceCard
      hint="Put it in REFLET_SECRET_KEY on your server, never in the browser or the repository."
      key={freshSecret.secret}
      onDismiss={dismissSecret}
      secret={freshSecret.secret}
      title={`Save the secret key for ${freshSecret.name} now`}
    />
  );
}

function AdminKeys() {
  const { organizationId } = useProjectContext();
  const keys = useQuery(api.feedback.api_admin.getApiKeys, { organizationId });
  const actions = useKeys(organizationId);
  const [isCreating, setIsCreating] = useState(false);
  const startCreating = () => setIsCreating(true);

  return (
    <SettingsPage
      actions={
        <>
          <ButtonLink render={<Link href="/docs/sdk" />} variant="ghost">
            SDK docs
            <ArrowUpRight aria-hidden="true" />
          </ButtonLink>
          <Button onClick={startCreating} variant="solid">
            <Plus aria-hidden="true" />
            New key
          </Button>
        </>
      }
      description={SUMMARY}
      title={PAGE_NAMES["/project/api-keys"]}
    >
      <div
        className={cn("flex flex-col gap-8", keys?.length === 0 && "flex-1")}
      >
        <FreshSecretCard actions={actions} keys={keys} />
        <KeyList actions={actions} keys={keys} onCreate={startCreating} />
      </div>
      <KeyExplainer />
      <NewKeyDialog
        onCreate={actions.create}
        onOpenChange={setIsCreating}
        open={isCreating}
      />
    </SettingsPage>
  );
}

export function KeysPage() {
  const { isAdmin, orgSlug } = useProjectContext();
  if (isAdmin) {
    return <AdminKeys />;
  }
  return (
    <SettingsPage description={SUMMARY} title={PAGE_NAMES["/project/api-keys"]}>
      <ReadOnlyNotice
        membersHref={`/dashboard/${orgSlug}/project/members`}
        toDo="show or create a key"
      />
      <KeyExplainer />
    </SettingsPage>
  );
}
