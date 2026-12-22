"use client";

import { buildGitHubInstallUrl } from "@/features/github/lib/github-install-url";
import { useProjectContext } from "@/features/project/components/project-context";
import { capture } from "@/lib/analytics";
import { authClient } from "@/lib/auth-client";

export interface GitHubConnect {
  anotherAccountHref: string | undefined;
  /** Undefined until the session is known. */
  href: string | undefined;
  track: () => void;
}

/** The way to GitHub and back. */
export function useGitHubConnect(): GitHubConnect {
  const { organizationId, orgSlug } = useProjectContext();
  const { data: session } = authClient.useSession();
  const target = { organizationId, orgSlug, userId: session?.user?.id };
  return {
    anotherAccountHref: buildGitHubInstallUrl({ ...target, account: "new" }),
    href: buildGitHubInstallUrl(target),
    track: () => capture("github_connected"),
  };
}
