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

/**
 * The way to GitHub and back. It takes a plain `<a>`: the address starts a
 * connection, so a `Link` that loads it early would start one by itself.
 */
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
