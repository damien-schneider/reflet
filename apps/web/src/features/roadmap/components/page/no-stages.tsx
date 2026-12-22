"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { EmptyState } from "@/components/state/empty-state";

interface NoStagesProps {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}

/** A workspace that never opened its board has no stages to show. */
export function NoStages({ isAdmin, organizationId }: NoStagesProps) {
  const ensureDefaults = useMutation(api.organizations.statuses.ensureDefaults);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      await ensureDefaults({ organizationId });
    } catch {
      toast.error("Couldn’t set up the stages. Try again.");
    }
    setIsCreating(false);
  };

  return (
    <EmptyState
      action={
        isAdmin ? (
          <Button
            disabled={isCreating}
            onClick={handleCreate}
            size="md"
            variant="surface"
          >
            {isCreating ? "Setting up…" : "Set up four stages"}
          </Button>
        ) : undefined
      }
      className="flex-1"
      description={
        isAdmin
          ? "Backlog, Planned, In progress and Done. Rename them, or add your own, right on the board."
          : "Ask an admin of this workspace to set up its stages."
      }
      title="This roadmap has no stages yet"
    />
  );
}
