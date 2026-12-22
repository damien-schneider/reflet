"use client";

import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import {
  PageBody,
  PageDescription,
  PageHeader,
  PageLayout,
  PageTitle,
} from "@ctrl-ui/react/ui/page-layout";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import {
  ArrowCounterClockwise,
  LockSimple,
  Trash,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { format, formatDistanceToNow } from "date-fns";
import { use, useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";

const SKELETON_ROWS = ["a", "b", "c"] as const;
const URGENT_DAYS_REMAINING = 3;

function TrashSkeleton() {
  return (
    <ul aria-busy="true" className="space-y-2">
      <li className="sr-only">Loading deleted feedback…</li>
      {SKELETON_ROWS.map((row) => (
        <li
          className="flex items-center justify-between gap-4 rounded-lg border p-4"
          key={row}
        >
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-7 w-20" />
        </li>
      ))}
    </ul>
  );
}

function TrashEmpty() {
  return (
    <Empty variant="outline">
      <EmptyHeader>
        <EmptyMedia>
          <Trash aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Trash is empty</EmptyTitle>
        <EmptyDescription className="text-pretty">
          Deleted feedback lands here for 30 days, so you can restore it if you
          change your mind.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function TrashAdminOnly() {
  return (
    <Empty variant="outline">
      <EmptyHeader>
        <EmptyMedia>
          <LockSimple aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Only admins can open the trash</EmptyTitle>
        <EmptyDescription className="text-pretty">
          Ask an admin of this project to restore deleted feedback.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

type DeletedFeedback = FunctionReturnType<
  typeof api.feedback.trash.listDeleted
>[number];

function DeletedAt({ deletedAt }: { deletedAt: number }) {
  return (
    <time
      dateTime={new Date(deletedAt).toISOString()}
      title={format(deletedAt, "PPpp")}
    >
      Deleted {formatDistanceToNow(deletedAt, { addSuffix: true })}
    </time>
  );
}

function TrashRow({ feedback }: { feedback: DeletedFeedback }) {
  const restoreFeedback = useMutation(api.feedback.actions.restore);
  const deleteForever = useMutation(api.feedback.trash.permanentlyDelete);
  const [pending, setPending] = useState<"restore" | "delete" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const run = async (kind: "restore" | "delete") => {
    setPending(kind);
    try {
      await (kind === "restore" ? restoreFeedback : deleteForever)({
        id: feedback._id,
      });
    } catch {
      toast.error(
        kind === "restore"
          ? "Couldn’t restore this feedback. Try again."
          : "Couldn’t delete this feedback. Try again."
      );
      setPending(null);
    }
  };

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-lg border p-4">
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="truncate text-sm font-medium" title={feedback.title}>
          {feedback.title}
        </h2>
        <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
          {feedback.deletedAt ? (
            <DeletedAt deletedAt={feedback.deletedAt} />
          ) : null}
          <Badge
            color={
              feedback.daysRemaining <= URGENT_DAYS_REMAINING
                ? "orange"
                : "neutral"
            }
            variant="outline"
          >
            {feedback.daysRemaining === 1
              ? "1 day left"
              : `${feedback.daysRemaining} days left`}
          </Badge>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button
          aria-label={`Delete ${feedback.title} forever`}
          disabled={pending !== null}
          onClick={() => setConfirmOpen(true)}
          size="sm"
          tone="danger"
          variant="ghost"
        >
          {pending === "delete" ? "Deleting…" : "Delete forever"}
        </Button>
        <Button
          aria-label={`Restore ${feedback.title}`}
          disabled={pending !== null}
          onClick={() => run("restore")}
          size="sm"
          variant="surface"
        >
          {pending === "restore" ? (
            <Spinner data-icon="inline-start" size="xs" />
          ) : (
            <ArrowCounterClockwise
              aria-hidden="true"
              className="size-4"
              data-icon="inline-start"
            />
          )}
          {pending === "restore" ? "Restoring…" : "Restore"}
        </Button>
      </div>
      <DestructiveConfirmDialog
        confirmLabel="Delete forever"
        description="Its votes, comments and screenshots are deleted too. This can’t be undone."
        onConfirm={() => run("delete")}
        onOpenChange={setConfirmOpen}
        open={confirmOpen}
        title={`Delete “${feedback.title}” forever?`}
      />
    </li>
  );
}

function TrashList({
  organizationId,
}: {
  organizationId: Id<"organizations">;
}) {
  const deletedFeedback = useQuery(api.feedback.trash.listDeleted, {
    organizationId,
  });
  if (deletedFeedback === undefined) {
    return <TrashSkeleton />;
  }
  if (deletedFeedback.length === 0) {
    return <TrashEmpty />;
  }
  return (
    <ul className="space-y-2">
      {deletedFeedback.map((feedback) => (
        <TrashRow feedback={feedback} key={feedback._id} />
      ))}
    </ul>
  );
}

function TrashBody({
  org,
}: {
  org: { _id: Id<"organizations">; role: string | null } | undefined;
}) {
  if (org === undefined) {
    return <TrashSkeleton />;
  }
  if (org.role !== "admin" && org.role !== "owner") {
    return <TrashAdminOnly />;
  }
  return <TrashList organizationId={org._id} />;
}

export default function TrashPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === null || org?.role === null) {
    return <OrgNotFound />;
  }

  return (
    <PageLayout width="content">
      <PageHeader>
        <PageTitle>Trash</PageTitle>
        <PageDescription>
          Deleted feedback is removed for good after 30 days. Restore anything
          you still need.
        </PageDescription>
      </PageHeader>
      <PageBody>
        <TrashBody org={org} />
      </PageBody>
    </PageLayout>
  );
}
