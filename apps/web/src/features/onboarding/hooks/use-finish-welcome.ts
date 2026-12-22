import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import type { SwitchId } from "@/features/onboarding/lib/channels";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** Turns on what was picked, then the welcome is over for the workspace. */
export function useFinishWelcome(organizationId: Id<"organizations">) {
  const updateWorkspace = useMutation(api.organizations.mutations.update);
  const updateSupport = useMutation(api.support.settings.update);
  const finishWelcome = useMutation(
    api.organizations.first_visit.finishWelcome
  );
  const [isFinishing, setIsFinishing] = useState(false);

  const run = (work: () => Promise<unknown>) =>
    withPending(setIsFinishing, async () => {
      try {
        await work();
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t save your answers. Try again.")
        );
      }
    });

  const turnOn = (picked: ReadonlySet<SwitchId>) =>
    run(async () => {
      if (picked.has("portal")) {
        await updateWorkspace({ id: organizationId, isPublic: true });
      }
      if (picked.has("support")) {
        await updateSupport({ organizationId, supportEnabled: true });
      }
      await finishWelcome({ organizationId, outcome: "completed" });
    });

  const skip = () =>
    run(() => finishWelcome({ organizationId, outcome: "skipped" }));

  return { isFinishing, skip, turnOn };
}
