"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import { useEffect, useState } from "react";

interface Branch {
  isProtected: boolean;
  name: string;
}

interface UseBranchesOptions {
  /** GitHub only answers for a connected repository. */
  isEnabled: boolean;
  organizationId: Id<"organizations">;
}

/** The branches on GitHub. Undefined while GitHub answers, null when it didn’t. */
export function useBranches({
  isEnabled,
  organizationId,
}: UseBranchesOptions): Branch[] | null | undefined {
  const listBranches = useAction(
    api.integrations.github.repo_actions.listBranches
  );
  const [branches, setBranches] = useState<Branch[] | null>();

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    let isCurrent = true;
    listBranches({ organizationId }).then(
      (list) => isCurrent && setBranches(list),
      () => isCurrent && setBranches(null)
    );
    return () => {
      isCurrent = false;
    };
  }, [isEnabled, listBranches, organizationId]);

  return branches;
}
