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
import {
  EditWebhookDialog,
  NewWebhookDialog,
} from "@/features/webhooks/components/webhook-dialog";
import { WebhookRow } from "@/features/webhooks/components/webhook-row";
import type { WebhookActions } from "@/features/webhooks/hooks/use-webhook-actions";
import { useWebhookActions } from "@/features/webhooks/hooks/use-webhook-actions";
import type { Webhook } from "@/features/webhooks/lib/webhook-facts";
import { useOpenRecord } from "@/hooks/use-open-record";

const SUMMARY =
  "Send a signed event to your own server when something happens to a request.";

function WebhookRows({
  actions,
  onEdit,
  webhooks,
}: {
  actions: WebhookActions;
  onEdit: (webhook: Webhook) => void;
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
          onEdit={onEdit}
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
  onEdit,
  webhooks,
}: {
  actions: WebhookActions;
  onCreate: () => void;
  onEdit: (webhook: Webhook) => void;
  webhooks: readonly Webhook[] | undefined;
}) {
  if (!webhooks) {
    return <ListSkeleton label="Loading webhooks" shape="table" />;
  }
  if (webhooks.length > 0) {
    return (
      <WebhookRows actions={actions} onEdit={onEdit} webhooks={webhooks} />
    );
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

/** Shown once, until it is saved or its webhook is gone, whoever deleted it. */
function FreshSecretCard({
  actions: { dismissSecret, freshSecret },
  webhooks,
}: {
  actions: WebhookActions;
  webhooks: readonly Webhook[] | undefined;
}) {
  const isListed = webhooks?.some(({ _id }) => _id === freshSecret?.webhookId);
  if (!(freshSecret && isListed)) {
    return null;
  }
  return (
    <SecretOnceCard
      hint="Your server checks the X-Reflet-Signature of each event with it."
      key={freshSecret.secret}
      onDismiss={dismissSecret}
      secret={freshSecret.secret}
      title={`Save the signing secret for ${freshSecret.name} now`}
    />
  );
}

function AdminWebhooks() {
  const { organizationId } = useProjectContext();
  const webhooks = useQuery(api.webhooks.queries.list, { organizationId });
  const actions = useWebhookActions(organizationId);
  const editing = useOpenRecord(webhooks ?? []);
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
        <FreshSecretCard actions={actions} webhooks={webhooks} />
        <WebhookContent
          actions={actions}
          onCreate={startCreating}
          onEdit={editing.open}
          webhooks={webhooks}
        />
      </div>
      <NewWebhookDialog
        onOpenChange={setIsCreating}
        onSubmit={actions.create}
        open={isCreating}
      />
      <EditWebhookDialog editing={editing} onSubmit={actions.save} />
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
