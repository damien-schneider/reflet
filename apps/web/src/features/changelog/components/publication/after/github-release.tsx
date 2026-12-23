"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import type { GithubState } from "@/features/changelog/lib/editor/github-release";
import {
  GITHUB_COPY,
  githubStateOf,
  pushProblemText,
} from "@/features/changelog/lib/editor/github-release";
import { buildGitHubInstallUrl } from "@/features/github/lib/github-install-url";
import { authClient } from "@/lib/auth-client";

const HEADING_ID = "github-release";

/** A button, not a page: GitHub asks for the missing right. */
function ReconnectLink({ org }: { org: MemberOrganization }) {
  const { data: session } = authClient.useSession();
  const href = buildGitHubInstallUrl({
    organizationId: org._id,
    orgSlug: org.slug,
    userId: session?.user.id,
  });
  return href ? (
    <ButtonLink className="self-start" href={href} variant="surface">
      Give access on GitHub
    </ButtonLink>
  ) : null;
}

function GithubText({
  release,
  state,
}: {
  release: Doc<"releases">;
  state: GithubState;
}) {
  const isProblem = state === "failed" || state === "no_access";
  const { githubHtmlUrl } = release;
  return (
    <Text as="p" size="label" tone={isProblem ? "warning" : "muted"}>
      {GITHUB_COPY[state].text}{" "}
      {state === "failed" ? `${pushProblemText(release)} ` : null}
      {githubHtmlUrl ? (
        <TextLink
          href={githubHtmlUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          View on GitHub
        </TextLink>
      ) : null}
    </Text>
  );
}

interface GithubReleaseProps {
  editing: Pick<ReleaseEditing, "choice" | "org" | "publication">;
  release: Doc<"releases">;
}

/** The twin of the release in the repository. */
export function GithubRelease({ editing, release }: GithubReleaseProps) {
  const { choice, org, publication } = editing;
  const state = githubStateOf(release);
  if (!(choice.repository || release.githubHtmlUrl)) {
    return null;
  }
  const { push } = GITHUB_COPY[state];

  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
      <Text as="p" id={HEADING_ID} size="caption" tone="muted" weight="medium">
        GitHub
      </Text>
      <GithubText release={release} state={state} />
      {push && choice.repository ? (
        <Button
          className="self-start"
          disabled={publication.isBusy}
          focusableWhenDisabled
          onClick={publication.pushToGithub}
          variant="surface"
        >
          {push}
        </Button>
      ) : null}
      {state === "no_access" ? <ReconnectLink org={org} /> : null}
    </section>
  );
}
