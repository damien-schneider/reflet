"use client";

import { Alert, AlertDescription, AlertTitle } from "@ctrl-ui/react/ui/alert";
import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { WarningCircle } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";

/** Inbound email only opens conversations while support is on, so say so where email is set up. */
export function SupportOffAlert({
  organizationId,
}: {
  organizationId: Id<"organizations">;
}) {
  const updateSupportSettings = useMutation(api.support.settings.update);
  const [isTurningOn, setIsTurningOn] = useState(false);

  const turnOnSupport = async () => {
    setIsTurningOn(true);
    try {
      await updateSupportSettings({ organizationId, supportEnabled: true });
    } catch {
      toast.error("Couldn’t turn on support. Try again.");
    }
    setIsTurningOn(false);
  };

  return (
    <Alert>
      <WarningCircle aria-hidden />
      <AlertTitle>Support is off</AlertTitle>
      <AlertDescription>
        <p className="text-pretty">
          New emails to your support address are turned away, and your public
          support page is hidden.
        </p>
        <Button
          className="mt-3"
          disabled={isTurningOn}
          onClick={turnOnSupport}
          size="xs"
          variant="surface"
        >
          Turn on support
        </Button>
      </AlertDescription>
    </Alert>
  );
}
