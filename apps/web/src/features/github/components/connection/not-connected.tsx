"use client";

import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import { GitMerge, RocketLaunch, Tag } from "@phosphor-icons/react";
import { GithubMark } from "@/components/brand/github-mark";
import { EmptyState } from "@/components/state/empty-state";
import { Notice } from "@/components/state/notice";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { ConnectActions } from "@/features/github/components/connection/connect-actions";
import { useProjectContext } from "@/features/project/components/project-context";

interface Benefit {
  icon: Icon;
  text: string;
  title: string;
}

const BENEFITS: readonly Benefit[] = [
  {
    icon: RocketLaunch,
    text: "A release you publish on GitHub becomes a release note in your changelog.",
    title: "Releases",
  },
  {
    icon: Tag,
    text: "Issues with the labels you pick become requests on your board.",
    title: "Issues",
  },
  {
    icon: GitMerge,
    text: "A merged pull request that says fixes reflet:<request ID> ships that request.",
    title: "Merges",
  },
];

function Benefits() {
  return (
    <ul className="grid gap-x-8 gap-y-6 md:grid-cols-3">
      {BENEFITS.map(({ icon: BenefitIcon, text, title }) => (
        <li className="flex flex-col gap-1.5" key={title}>
          <BenefitIcon
            aria-hidden="true"
            className="text-muted-foreground mb-1 size-5"
          />
          <Heading level={2} size="heading-4">
            {title}
          </Heading>
          <Text as="p" className="text-pretty" tone="muted">
            {text}
          </Text>
        </li>
      ))}
    </ul>
  );
}

export function NotConnected() {
  const { isAdmin, orgSlug } = useProjectContext();
  return (
    <>
      {isAdmin ? (
        <EmptyState
          action={<ConnectActions isCentered label="Connect GitHub" />}
          description="You choose the repository on GitHub, then come back here."
          icon={<GithubMark />}
          title="Connect the repository you ship from"
        />
      ) : (
        <ReadOnlyNotice
          membersHref={`/dashboard/${orgSlug}/project/members`}
          toDo="connect GitHub"
        />
      )}
      <Benefits />
    </>
  );
}

/** Syncing stops with the person whose GitHub account it used. */
export function OwnerLeft() {
  const { isAdmin } = useProjectContext();
  return (
    <div className="flex flex-col items-start gap-4">
      <Notice className="w-full" tone="limit">
        The person who connected GitHub left this workspace, so nothing syncs
        anymore.{" "}
        {isAdmin
          ? "Reconnect it with your own account."
          : "Ask an admin to reconnect it."}
      </Notice>
      {isAdmin ? <ConnectActions label="Reconnect GitHub" /> : null}
    </div>
  );
}
