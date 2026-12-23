"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight, Plus, WebhooksLogo } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { SecretOnceCard } from "@/components/developer/secret-once-card";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { EmptyState } from "@/components/state/empty-state";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsPage } from "@/features/project/components/settings-page";
import {
  WEBHOOK_COLUMNS,
  WEBHOOK_GRID,
} from "@/features/webhooks/components/webhook-columns";
import { WebhookDialog } from "@/features/webhooks/components/webhook-dialog";
import { WebhookRow } from "@/features/webhooks/components/webhook-row";
import type { WebhookActions } from "@/features/webhooks/hooks/use-webhook-actions";
import { useWebhookActions } from "@/features/webhooks/hooks/use-webhook-actions";
import type { Webhook } from "@/features/webhooks/lib/webhook-facts";

const SUMMARY =
  "Send a signed event to your own server when something happens to a request.";

function WebhookRows({
  actions,
  webhooks,
}: {
  actions: WebhookActions;
  webhooks: readonly Webhook[];
}) {
  /** A single endpoint is what you came for. */
  const [openId, setOpenId] = useState<string | null>(
    webhooks.length === 1 ? (webhooks[0]?._id ?? null) : null
  );
  return (
    <RowCard
      head={{ columns: WEBHOOK_COLUMNS, gridClass: WEBHOOK_GRID }}
      label="Webhooks"
    >
      {webhooks.map((webhook) => (
        <WebhookRow
          actions={actions}
          isOpen={openId === webhook._id}
          key={webhook._id}
          onOpenChange={(isOpen) => setOpenId(isOpen ? webhook._id : null)}
          webhook={webhook}
        />
      ))}
    </RowCard>
  );
}

function WebhookContent({
  actions,
  onCreate,
  webhooks,
}: {
  actions: WebhookActions;
  onCreate: () => void;
  webhooks: readonly Webhook[] | undefined;
}) {
  if (!webhooks) {
    return <ListSkeleton label="Loading webhooks" shape="table" />;
  }
  if (webhooks.length > 0) {
    return <WebhookRows actions={actions} webhooks={webhooks} />;
  }
  return (
    <EmptyState
      action={
        <Button onClick={onCreate} variant="solid">
          Add your first webhook
        </Button>
      }
      description="Add an endpoint and your own tools hear about new requests, stage changes and survey answers."
      icon={<WebhooksLogo aria-hidden="true" />}
      title="No webhooks yet"
    />
  );
}

function AdminWebhooks() {
  const { organizationId } = useProjectContext();
  const webhooks = useQuery(api.webhooks.queries.list, { organizationId });
  const actions = useWebhookActions(organizationId);
  const [isCreating, setIsCreating] = useState(false);
  const startCreating = () => setIsCreating(true);

  return (
    <SettingsPage
      actions={
        <>
          <ButtonLink render={<Link href="/docs/webhooks" />} variant="ghost">
            Webhook docs
            <ArrowUpRight aria-hidden="true" />
          </ButtonLink>
          <Button onClick={startCreating} variant="solid">
            <Plus aria-hidden="true" />
            New webhook
          </Button>
        </>
      }
      description={SUMMARY}
      title={PAGE_NAMES["/project/webhooks"]}
    >
      <div className="flex flex-1 flex-col gap-8">
        {actions.freshSecret ? (
          <SecretOnceCard
            hint="Your server checks the X-Reflet-Signature of each event with it."
            key={actions.freshSecret.secret}
            onDismiss={actions.dismissSecret}
            secret={actions.freshSecret.secret}
            title={`Save the signing secret for ${actions.freshSecret.name} now`}
          />
        ) : null}
        <WebhookContent
          actions={actions}
          onCreate={startCreating}
          webhooks={webhooks}
        />
      </div>
      <WebhookDialog
        onOpenChange={setIsCreating}
        onSubmit={actions.create}
        open={isCreating}
      />
    </SettingsPage>
  );
}

export function WebhooksPage() {
  const { isAdmin, orgSlug } = useProjectContext();
  if (isAdmin) {
    return <AdminWebhooks />;
  }
  return (
    <SettingsPage description={SUMMARY} title={PAGE_NAMES["/project/webhooks"]}>
      <ReadOnlyNotice
        membersHref={`/dashboard/${orgSlug}/project/members`}
        toDo="add or change a webhook"
      />
    </SettingsPage>
  );
}
