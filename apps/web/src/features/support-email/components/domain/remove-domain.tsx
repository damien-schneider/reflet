"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface RemoveDomainProps {
  domain: string;
  organizationId: Id<"organizations">;
}

/** Asks first: the records have to be added again to come back. */
export function RemoveDomain({ domain, organizationId }: RemoveDomainProps) {
  const removeDomain = useMutation(
    api.support.email.domains.mutations.removeSendingDomain
  );
  const [isOpen, setIsOpen] = useState(false);

  const remove = async () => {
    try {
      await removeDomain({ organizationId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t remove the domain. Try again.")
      );
    }
  };

  return (
    <>
      <Button
        className="[--cui-button-padding-inline:0px]"
        onClick={() => setIsOpen(true)}
        size="sm"
        variant="quiet"
      >
        Remove domain
      </Button>
      <DestructiveConfirmDialog
        confirmLabel="Remove domain"
        description={`Replies stop going out from ${domain}. Customers with a confirmed address get a link to your reply instead. To use this domain again, you add its records again.`}
        onConfirm={remove}
        onOpenChange={setIsOpen}
        open={isOpen}
        title={`Remove ${domain}?`}
      />
    </>
  );
}
