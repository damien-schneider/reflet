"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import { useEffect, useState } from "react";
import type { GitHubLabel } from "@/features/github/lib/label-mapping";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface LabelsResult {
  error: string | null;
  labels: GitHubLabel[];
}

/** The labels of the repository, read when the dialog that needs them opens. */
export function useGitHubLabels(
  organizationId: Id<"organizations">
): LabelsResult | null {
  const listLabels = useAction(
    api.integrations.github.client_actions.listLabels
  );
  const [result, setResult] = useState<LabelsResult | null>(null);

  useEffect(() => {
    let isCurrent = true;
    listLabels({ organizationId }).then(
      (labels) => {
        if (isCurrent) {
          setResult({ error: null, labels });
        }
      },
      (error: unknown) => {
        if (isCurrent) {
          setResult({
            error: convexErrorMessage(
              error,
              "Couldn’t read the labels from GitHub. Close this and try again."
            ),
            labels: [],
          });
        }
      }
    );
    return () => {
      isCurrent = false;
    };
  }, [listLabels, organizationId]);

  return result;
}
