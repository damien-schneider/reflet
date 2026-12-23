"use client";

import type { PublicationState } from "@reflet/backend/convex/feedback/property_values";
import type { OwnerChoice } from "@/features/feedback/actions/use-assign-owner";
import { useAssignOwner } from "@/features/feedback/actions/use-assign-owner";
import { useChangeAudience } from "@/features/feedback/actions/use-change-audience";
import { useMoveStage } from "@/features/feedback/actions/use-move-stage";
import { useTrashRequests } from "@/features/feedback/actions/use-trash-request";
import { groupOf } from "@/features/feedback/requests/list/group-requests";
import type { useHeldRows } from "@/features/feedback/requests/list/use-held-rows";
import type { KeptPlace } from "@/features/feedback/requests/list/use-kept-place";
import type { RequestRow, Stage } from "@/features/feedback/workspace/types";

type Requests = readonly RequestRow[];

const idsOf = (requests: Requests) => requests.map(({ _id }) => _id);

/** What takes a request to another group, behind a filter or off the list. */
export function useRowChanges(
  { hold: holdPlace }: KeptPlace,
  { held, hold: holdRows }: ReturnType<typeof useHeldRows>
) {
  const assignOwner = useAssignOwner();
  const changeAudience = useChangeAudience();
  const moveStage = useMoveStage();
  const trash = useTrashRequests();
  return {
    assign: (requests: Requests, owner: OwnerChoice) => {
      holdPlace(idsOf(requests));
      assignOwner(requests, owner);
    },
    changeAudience: (requests: Requests, state: PublicationState) => {
      holdPlace(idsOf(requests));
      changeAudience(requests, state);
    },
    move: (requests: Requests, stage: Stage) => {
      holdPlace(idsOf(requests));
      holdRows(
        requests.map((request) => ({
          _id: request._id,
          group: held.get(request._id) ?? groupOf(request),
        }))
      );
      moveStage(idsOf(requests), stage);
    },
    trash: (requests: Requests) => {
      holdPlace(idsOf(requests));
      return trash(idsOf(requests));
    },
  };
}
