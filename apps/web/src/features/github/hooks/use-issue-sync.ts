"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction, useMutation } from "convex/react";
import { useState } from "react";
import type { PromoteTrigger } from "@/features/github/lib/github-connection";
import { runOrToast } from "@/features/github/lib/github-settings-errors";
import type { StageStatus } from "@/lib/stage";

const DEFAULT_PROMOTE_STATUS: StageStatus = "planned";

/** What goes from GitHub issues to requests, and back. */
export function useIssueSync(organizationId: Id<"organizations">) {
  const read = useAction(api.integrations.github.client_actions.syncIssues);
  const toggle = useMutation(
    api.integrations.github.issue_sync.toggleIssuesSync
  );
  const promote = useMutation(
    api.integrations.github.issue_sync.setPromoteTrigger
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const setImport = (enabled: boolean, autoSync: boolean) =>
    runOrToast(
      () => toggle({ autoSync, enabled, organizationId }),
      "Couldn’t change how issues come in. Try again."
    );

  const setPromote = (
    promoteTrigger: PromoteTrigger,
    status: StageStatus = DEFAULT_PROMOTE_STATUS
  ) =>
    runOrToast(
      () =>
        promote({
          organizationId,
          promoteStatus: promoteTrigger === "on_status" ? status : undefined,
          promoteTrigger,
        }),
      "Couldn’t change when issues are opened. Try again."
    );

  const syncNow = async () => {
    setIsSyncing(true);
    await runOrToast(
      () => read({ organizationId, state: "all" }),
      "Couldn’t read the issues from GitHub. Try again."
    );
    setIsSyncing(false);
  };

  return { isSyncing, setImport, setPromote, syncNow };
}
