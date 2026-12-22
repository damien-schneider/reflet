"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PencilSimple } from "@phosphor-icons/react";
import { format } from "date-fns";
import Link from "next/link";
import { PersonAvatar } from "@/components/person/person-avatar";
import { EmailCountdown } from "@/features/changelog/components/releases/email-countdown";
import { ReleaseMenu } from "@/features/changelog/components/releases/release-menu";
import type { ReleaseActions } from "@/features/changelog/hooks/releases/use-release-actions";
import type {
  ReleaseRow as Release,
  SubscriberCount,
} from "@/features/changelog/lib/releases/release-copy";
import {
  isUntitled,
  releaseLine,
  releaseName,
} from "@/features/changelog/lib/releases/release-copy";
import { editReleaseHref } from "@/features/changelog/lib/releases/release-links";
import { RELEASE_ORIGINS } from "@/features/changelog/lib/releases/release-origin";
import { nearDayLabel } from "@/lib/moment-label";

export interface RowSelection {
  isSelected: boolean;
  onToggle: () => void;
}

interface ReleaseRowProps {
  actions: ReleaseActions | null;
  orgSlug: string;
  release: Release;
  /** Set while drafts are picked: a checkbox takes the place of the mark. */
  selection?: RowSelection;
  subscribers: SubscriberCount | null;
}

function OriginMark({ origin }: Pick<Release, "origin">) {
  const { icon: OriginIcon, label } = RELEASE_ORIGINS[origin];
  return (
    <span className="text-muted-foreground shrink-0 self-start pt-0.5 sm:self-center sm:pt-0">
      <OriginIcon aria-hidden="true" className="size-5" />
      <span className="sr-only">{label}. </span>
    </span>
  );
}

function RowLine({
  actions,
  release,
  subscribers,
}: Pick<ReleaseRowProps, "actions" | "release" | "subscribers">) {
  const { announcesAt } = release;
  const { isWarning, text } = releaseLine(release, subscribers);
  const line = (
    <Text
      as="p"
      className="line-clamp-2 min-w-0 sm:line-clamp-1"
      size="label"
      tone={isWarning ? "warning" : "muted"}
    >
      {text}
    </Text>
  );
  return announcesAt === undefined ? (
    line
  ) : (
    <EmailCountdown
      fallback={line}
      onUndo={actions ? () => actions.undoPublish(release.id) : undefined}
      until={announcesAt}
    />
  );
}

function RowTitle({
  orgSlug,
  release,
}: Pick<ReleaseRowProps, "orgSlug" | "release">) {
  const { title, version } = release;
  return (
    <div className="flex min-w-0 items-baseline gap-2.5">
      <Link
        className="min-w-0 outline-none after:absolute after:inset-0"
        data-release-link=""
        href={editReleaseHref(orgSlug, release.id)}
      >
        <Text
          as="span"
          className="line-clamp-2 break-words sm:line-clamp-1"
          size="heading-4"
          tone={isUntitled(title) ? "muted" : "foreground"}
        >
          {releaseName(title)}
        </Text>
      </Link>
      {version ? (
        <Text
          as="span"
          className="max-w-32 shrink-0 truncate"
          numeric
          size="label"
          title={version}
          tone="muted"
          weight="medium"
        >
          {version}
        </Text>
      ) : null}
    </div>
  );
}

const dateOf = ({
  publishedAt,
  scheduledPublishAt,
  updatedAt,
}: Release): string => {
  const day = publishedAt ?? scheduledPublishAt;
  return day === undefined
    ? `Edited ${nearDayLabel(updatedAt)}`
    : format(day, "MMM d, yyyy");
};

/** One release on one line: what it is, who got it, when. */
export function ReleaseRow({
  actions,
  orgSlug,
  release,
  selection,
  subscribers,
}: ReleaseRowProps) {
  const { author } = release;
  const isOpenable = actions !== null && release.publishedAt === undefined;
  return (
    <li
      className="border-line before:bg-hover has-[[data-release-link]:focus-visible]:before:outline-ring relative isolate flex items-center gap-3.5 border-t py-3 before:absolute before:-inset-x-3 before:inset-y-0 before:-z-1 before:rounded-md before:opacity-0 before:transition-opacity before:duration-(--duration-fast) hover:before:opacity-100 has-[[data-release-link]:focus-visible]:before:opacity-100 has-[[data-release-link]:focus-visible]:before:outline-2"
      data-release-id={release.id}
    >
      {selection ? (
        <span className="relative z-1 flex size-5 shrink-0 items-center justify-center">
          <Checkbox
            aria-label={`Select ${releaseName(release.title)}`}
            checked={selection.isSelected}
            onCheckedChange={selection.onToggle}
          />
        </span>
      ) : (
        <OriginMark origin={release.origin} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <RowTitle orgSlug={orgSlug} release={release} />
        <RowLine
          actions={actions}
          release={release}
          subscribers={subscribers}
        />
        <Text as="span" className="sm:hidden" size="label" tone="muted">
          {dateOf(release)}
        </Text>
      </div>
      {isOpenable ? (
        <ButtonLink
          aria-label={`Open the draft of ${releaseName(release.title)}`}
          className="relative z-1 max-sm:hidden"
          render={<Link href={editReleaseHref(orgSlug, release.id)} />}
          size="xs"
          variant="surface"
        >
          <PencilSimple aria-hidden="true" />
          Open draft
        </ButtonLink>
      ) : null}
      {author ? (
        <PersonAvatar
          className="max-sm:hidden"
          isLabelled
          person={{ ...author, avatarUrl: author.image }}
          size={24}
        />
      ) : null}
      <Text
        as="span"
        className="w-28 shrink-0 text-right max-sm:hidden"
        numeric
        size="label"
        tone="muted"
      >
        {dateOf(release)}
      </Text>
      <span className="relative z-1 flex w-6 shrink-0 justify-end">
        <ReleaseMenu actions={actions} orgSlug={orgSlug} release={release} />
      </span>
    </li>
  );
}
