"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** Opens the public page of a workspace to everyone, with a way back. */
export const usePublishPortal = () => {
  const update = useMutation(api.organizations.mutations.update);
  const [isPending, setIsPending] = useState(false);

  const publish = ({
    _id: id,
    name,
  }: Pick<MemberOrganization, "_id" | "name">): Promise<boolean> =>
    withPending(setIsPending, async () => {
      try {
        await update({ id, isPublic: true });
        showUndoToast({
          message: `Everyone can see the public page of ${name}`,
          onUndo: () => update({ id, isPublic: false }),
        });
        return true;
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t make the page public. Try again.")
        );
        return false;
      }
    });

  return { isPending, publish };
};
