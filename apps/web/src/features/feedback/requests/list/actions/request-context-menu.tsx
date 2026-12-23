"use client";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@ctrl-ui/react/ui/context-menu";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { useState } from "react";
import { usePinRequest } from "@/features/feedback/actions/use-pin-request";
import { WithRepliesGoingPublic } from "@/features/feedback/properties/with-replies-going-public";
import type { RequestListActions } from "@/features/feedback/requests/list/actions/use-request-list-actions";
import {
  compareHref,
  requestHref,
} from "@/features/feedback/workspace/request-links";
import type { RequestRow } from "@/features/feedback/workspace/types";
import { copyLink } from "@/lib/copy-link";

interface MenuItemsProps {
  actions: RequestListActions;
  request: RequestRow;
}

function AdminItems({ actions, request }: MenuItemsProps) {
  const pin = usePinRequest();
  const isPublic = publicationState(request) === "approved";
  return (
    <>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={() => pin(request)}>
        {request.isPinned ? "Unpin" : "Pin to the top"}
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() =>
          actions.changeAudience([request], isPublic ? "internal" : "approved")
        }
      >
        {isPublic ? (
          "Show to the team only"
        ) : (
          <WithRepliesGoingPublic
            requests={[request]}
            workspace={actions.workspace}
          >
            Show to everyone
          </WithRepliesGoingPublic>
        )}
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={() => actions.trash([request])} tone="danger">
        Move to the trash
      </ContextMenuItem>
    </>
  );
}

function MenuItems({ actions, request }: MenuItemsProps) {
  const router = useRouter();
  const { isAdmin, slug } = actions.workspace;
  const href = requestHref(slug, request._id);
  return (
    <>
      <ContextMenuItem onClick={() => window.open(href, "_blank", "noopener")}>
        Open in a new tab
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() => copyLink(`${window.location.origin}${href}`)}
      >
        Copy link
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() => {
          actions.rememberVisit(request._id);
          router.push(compareHref(slug, { firstId: request._id }));
        }}
      >
        Compare with another
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem onClick={() => actions.showMenu(request._id, "stage")}>
        Change stage
        <ContextMenuShortcut>S</ContextMenuShortcut>
      </ContextMenuItem>
      {isAdmin ? (
        <ContextMenuItem onClick={() => actions.showMenu(request._id, "owner")}>
          Change owner
          <ContextMenuShortcut>A</ContextMenuShortcut>
        </ContextMenuItem>
      ) : null}
      <ContextMenuItem onClick={() => actions.toggle(request._id)}>
        {actions.selectedIds.has(request._id) ? "Deselect" : "Select"}
        <ContextMenuShortcut>X</ContextMenuShortcut>
      </ContextMenuItem>
      {isAdmin ? <AdminItems actions={actions} request={request} /> : null}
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

/**
 * One menu for every row. Between the rows the browser keeps its own. The rows
 * are what Tab stops at, and Shift F10 on one opens the menu.
 */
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
        tabIndex={-1}
      >
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent>
        {request ? <MenuItems actions={actions} request={request} /> : null}
      </ContextMenuContent>
    </ContextMenu>
  );
}
