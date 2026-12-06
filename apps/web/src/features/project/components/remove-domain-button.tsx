"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Trash } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";

export function RemoveDomainButton({
  disabled,
  domain,
  organizationId,
  subdomain,
}: {
  disabled: boolean;
  domain: string;
  organizationId: Id<"organizations">;
  subdomain: string;
}) {
  const removeDomain = useMutation(api.domains.publicMutations.removeDomain);
  const [open, setOpen] = useState(false);

  const handleRemove = async () => {
    try {
      await removeDomain({ organizationId });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn’t remove the domain"
      );
    }
  };

  return (
    <>
      <Button
        disabled={disabled}
        onClick={() => setOpen(true)}
        size="sm"
        tone="danger"
        variant="surface"
      >
        <Trash aria-hidden />
        Remove
      </Button>
      <DestructiveConfirmDialog
        confirmLabel="Remove domain"
        description={`Links to ${domain} stop working. Your portal stays available at ${subdomain}.`}
        onConfirm={handleRemove}
        onOpenChange={setOpen}
        open={open}
        title={`Remove ${domain}?`}
      />
    </>
  );
}
