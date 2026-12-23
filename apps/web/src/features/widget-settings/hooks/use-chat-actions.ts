"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useProjectContext } from "@/features/project/components/project-context";
import type { ChatId } from "@/features/widget-settings/lib/widget-values";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** What a live chat does at once, without waiting for "Save changes". */
export function useChatActions() {
  const { organizationId } = useProjectContext();
  const createChat = useMutation(api.widget.admin.create);
  const removeChat = useMutation(api.widget.admin_settings.remove);
  const updateSupport = useMutation(api.support.settings.update);

  const report = async <Result>(
    run: () => Promise<Result>,
    fallback: string
  ): Promise<Result | null> => {
    try {
      return await run();
    } catch (error) {
      toast.error(convexErrorMessage(error, fallback));
      return null;
    }
  };

  return {
    create: async (name: string): Promise<ChatId | null> => {
      const created = await report(
        () => createChat({ name, organizationId }),
        "Couldn’t add the chat. Try again."
      );
      return created?.id ?? null;
    },
    remove: (widgetId: ChatId) =>
      report(
        () => removeChat({ widgetId }),
        "Couldn’t delete the chat. Try again."
      ),
    turnOnSupport: () =>
      report(
        () => updateSupport({ organizationId, supportEnabled: true }),
        "Couldn’t turn on support. Try again."
      ),
  };
}
