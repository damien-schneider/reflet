"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import { useEffect, useState } from "react";
import type { Repository } from "@/features/github/lib/repository-choice";
import { convexErrorMessage } from "@/lib/convex-error-message";

const NONE_VISIBLE =
  "Reflet can’t see a repository yet. On GitHub, give the Reflet app access to one, then try again.";
const NO_ANSWER = "GitHub didn’t answer. Try again in a moment.";

interface RepositoriesResult {
  error: string | null;
  repositories: Repository[];
}

type ListRepositories = (args: {
  organizationId: Id<"organizations">;
}) => Promise<Repository[]>;

async function loadRepositories(
  listRepositories: ListRepositories,
  organizationId: Id<"organizations">
): Promise<RepositoriesResult> {
  try {
    const repositories = await listRepositories({ organizationId });
    return {
      error: repositories.length === 0 ? NONE_VISIBLE : null,
      repositories,
    };
  } catch (error) {
    return { error: convexErrorMessage(error, NO_ANSWER), repositories: [] };
  }
}

/** Asks GitHub which repositories Reflet may use. Mount it when the choice shows. */
export function useGitHubRepositories(organizationId: Id<"organizations">) {
  const listRepositories = useAction(
    api.integrations.github.client_actions.listRepositories
  );
  const [result, setResult] = useState<RepositoriesResult | null>(null);

  useEffect(() => {
    let isCurrent = true;
    loadRepositories(listRepositories, organizationId).then((next) => {
      if (isCurrent) {
        setResult(next);
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [listRepositories, organizationId]);

  const retry = async () => {
    setResult(null);
    setResult(await loadRepositories(listRepositories, organizationId));
  };

  return {
    error: result?.error ?? null,
    isLoading: result === null,
    repositories: result?.repositories ?? [],
    retry,
  };
}
