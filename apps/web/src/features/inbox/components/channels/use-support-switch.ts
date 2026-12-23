import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** The one switch behind the support page, the chat and the support email. */
export function useSupportSwitch(organizationId: Id<"organizations">) {
  const settings = useQuery(api.support.settings.get, { organizationId });
  const update = useMutation(api.support.settings.update);
  const [isSaving, setIsSaving] = useState(false);

  const turn = async (supportEnabled: boolean) => {
    try {
      await withPending(setIsSaving, () =>
        update({ organizationId, supportEnabled })
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t change the setting. Try again.")
      );
    }
  };

  return {
    /** Undefined until the saved setting is here. */
    isOn: settings?.supportEnabled,
    isSaving,
    turn,
  };
}
