"use client";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@ctrl-ui/react/ui/context-menu";
import { toast } from "@ctrl-ui/react/ui/toast";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { useState } from "react";
import { useChangeAudience } from "@/features/feedback/actions/use-change-audience";
import { usePinRequest } from "@/features/feedback/actions/use-pin-request";
import { useTrashRequests } from "@/features/feedback/actions/use-trash-request";
import type { RequestListActions } from "@/features/feedback/requests/list/use-request-list-actions";
import {
  compareHref,
  requestHref,
} from "@/features/feedback/workspace/request-links";
import type { RequestRow } from "@/features/feedback/workspace/types";

interface MenuItemsProps {
  actions: RequestListActions;
  request: RequestRow;
}

function AdminItems({ request }: Pick<MenuItemsProps, "request">) {
  const changeAudience = useChangeAudience();
  const pin = usePinRequest();
  const trash = useTrashRequests();
  const isPublic = publicationState(request) === "approved";
  return (
    <>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={() => pin(request)}>
        {request.isPinned ? "Unpin" : "Pin to the top"}
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() =>
          changeAudience([request], isPublic ? "internal" : "approved")
        }
      >
        {isPublic ? "Show to the team only" : "Show to everyone"}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={() => trash([request._id])} tone="danger">
        Move to the trash
      </ContextMenuItem>
    </>
  );
}

function MenuItems({ actions, request }: MenuItemsProps) {
  const router = useRouter();
  const { isAdmin, slug } = actions.workspace;
  const href = requestHref(slug, request._id);
  const copyLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}${href}`);
    toast.success("Link copied.");
  };
  return (
    <>
      <ContextMenuItem onClick={() => window.open(href, "_blank", "noopener")}>
        Open in a new tab
      </ContextMenuItem>
      <ContextMenuItem onClick={copyLink}>Copy link</ContextMenuItem>
      <ContextMenuItem
        onClick={() => router.push(compareHref(slug, { firstId: request._id }))}
      >
        Compare with another
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem
        onClick={() => actions.setMenu({ id: request._id, kind: "stage" })}
      >
        Change stage
        <ContextMenuShortcut>S</ContextMenuShortcut>
      </ContextMenuItem>
      {isAdmin ? (
        <ContextMenuItem
          onClick={() => actions.setMenu({ id: request._id, kind: "owner" })}
        >
          Change owner
          <ContextMenuShortcut>A</ContextMenuShortcut>
        </ContextMenuItem>
      ) : null}
      <ContextMenuItem onClick={() => actions.toggle(request._id)}>
        {actions.selectedIds.has(request._id) ? "Deselect" : "Select"}
        <ContextMenuShortcut>X</ContextMenuShortcut>
      </ContextMenuItem>
      {isAdmin ? <AdminItems request={request} /> : null}
    </>
  );
}

interface RequestContextMenuProps {
  actions: RequestListActions;
  children: ReactNode;
  requests: readonly RequestRow[];
}

const rowIdUnder = ({ target }: MouseEvent): string | undefined =>
  target instanceof Element
    ? target.closest<HTMLElement>("[data-request-id]")?.dataset.requestId
    : undefined;

/** One menu for every row. Between the rows the browser keeps its own. */
export function RequestContextMenu({
  actions,
  children,
  requests,
}: RequestContextMenuProps) {
  const [requestId, setRequestId] = useState<string>();
  const request = requests.find(({ _id }) => _id === requestId);
  return (
    <ContextMenu>
      <ContextMenuTrigger
        className="flex flex-col gap-7 select-auto"
        onContextMenuCapture={(event) => {
          const id = rowIdUnder(event);
          setRequestId(id);
          if (!id) {
            event.stopPropagation();
          }
        }}
      >
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent>
        {request ? <MenuItems actions={actions} request={request} /> : null}
      </ContextMenuContent>
    </ContextMenu>
  );
}
