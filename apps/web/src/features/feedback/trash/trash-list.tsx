"use client";

import { MagnifyingGlassIcon, TrashIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { SearchField } from "@/components/list/search-field";
import { EmptyState } from "@/components/state/empty-state";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { TrashRow } from "@/features/feedback/trash/trash-row";
import type { TrashedRequest } from "@/features/feedback/trash/use-trash-actions";
import { useTrashActions } from "@/features/feedback/trash/use-trash-actions";
import { authorName } from "@/features/feedback/workspace/request-person";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

/** Fewer than this are found faster by looking. */
const SEARCH_FROM = 8;

const matches = ({ author, title }: TrashedRequest, query: string): boolean =>
  `${title} ${authorName(author)}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());

export function TrashSkeleton() {
  return <ListSkeleton label="Loading the trash" shape="request" />;
}

interface AskedToDelete {
  isOpen: boolean;
  /** Stays while the dialog closes, so its title does not go blank. */
  request: TrashedRequest | null;
}

function DeleteDialog({
  isOpen,
  onConfirm,
  onOpenChange,
  request,
}: AskedToDelete & {
  onConfirm: (request: TrashedRequest) => void;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <DestructiveConfirmDialog
      confirmLabel="Delete forever"
      description="Its votes, replies and screenshots go with it. This can’t be undone."
      onConfirm={() => request && onConfirm(request)}
      onOpenChange={onOpenChange}
      open={isOpen}
      title={`Delete “${request?.title ?? ""}” forever?`}
    />
  );
}

/** What was deleted in the last 30 days, the newest first. */
export function TrashList({ workspace }: { workspace: RequestWorkspace }) {
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState<AskedToDelete>({
    isOpen: false,
    request: null,
  });
  const { busyId, deleteForever, putBack } = useTrashActions();
  const requests = useQuery(api.feedback.trash.listDeleted, {
    organizationId: workspace.id,
  });
  if (requests === undefined) {
    return <TrashSkeleton />;
  }
  if (requests.length === 0) {
    return (
      <EmptyState
        description="If you delete a request by mistake, you can restore it here."
        icon={<TrashIcon aria-hidden="true" />}
        title="The trash is empty"
      />
    );
  }
  const shown = requests.filter((request) => matches(request, query));
  return (
    <div className="flex flex-col gap-6">
      {requests.length >= SEARCH_FROM ? (
        <SearchField
          label="Search the trash"
          onValueChange={setQuery}
          slashToFocus
          value={query}
        />
      ) : null}
      {shown.length === 0 ? (
        <EmptyState
          icon={<MagnifyingGlassIcon aria-hidden="true" />}
          title="Nothing in the trash matches"
        />
      ) : (
        <ul
          aria-label="Deleted requests"
          className="-mx-3 flex flex-col sm:-mx-4"
        >
          {shown.map((request) => (
            <TrashRow
              isBusy={busyId === request._id}
              key={request._id}
              onDelete={() => setAsked({ isOpen: true, request })}
              onRestore={() => putBack(request)}
              request={request}
            />
          ))}
        </ul>
      )}
      <DeleteDialog
        {...asked}
        onConfirm={deleteForever}
        onOpenChange={(isOpen) => setAsked({ ...asked, isOpen })}
      />
    </div>
  );
}
