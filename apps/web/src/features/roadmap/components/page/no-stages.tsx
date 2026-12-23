"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { DEFAULT_STATUSES } from "@reflet/backend/convex/organizations/status_definitions";
import { useMutation } from "convex/react";
import { useState } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { EmptyState } from "@/components/state/empty-state";
import { andWords } from "@/lib/list-words";

const FIRST_STAGES = andWords(DEFAULT_STATUSES.map(({ name }) => name));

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
            focusableWhenDisabled
            onClick={handleCreate}
            variant="solid"
          >
            {isCreating ? "Setting up…" : "Set up these stages"}
          </Button>
        ) : undefined
      }
      description={
        isAdmin
          ? `${FIRST_STAGES}. Rename them, or add your own, right on the board.`
          : "Ask an admin of this workspace to set up its stages."
      }
      icon={<ProductIcon name="roadmap" />}
      title="This roadmap has no stages yet"
    />
  );
}
