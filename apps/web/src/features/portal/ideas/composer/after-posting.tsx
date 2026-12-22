"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { HourglassMediumIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { RelativeAge } from "@/components/list/relative-age";
import { Notice } from "@/components/state/notice";
import type { Posted } from "@/features/portal/ideas/composer/use-post-idea";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";

/** Says where the idea went, in the place it was written. */
export function PostedNote({
  portal: { links, org },
  posted,
}: {
  portal: Portal;
  posted: Posted | null;
}) {
  return (
    <div role="status">
      {posted?.kind === "published" ? (
        <Notice
          action={
            <ButtonLink
              render={<Link href={links.idea(posted.ideaId)} />}
              size="sm"
              variant="surface"
            >
              Open it
            </ButtonLink>
          }
        >
          Your idea is on the board.
        </Notice>
      ) : null}
      {posted?.kind === "held" || posted?.kind === "sent" ? (
        <Notice>
          Thanks. Your idea is with the {org.name} team, and it goes on the
          board once they publish it.
        </Notice>
      ) : null}
    </div>
  );
}

/** Ideas the team hasn't published yet. Only their author sees this list. */
export function HeldIdeas({
  portal: { org },
  viewer,
}: {
  portal: Pick<Portal, "org">;
  viewer: PortalViewer;
}) {
  const held =
    useQuery(
      api.feedback.portal.listMyHeldIdeas,
      viewer.kind === "person" ? { organizationId: org._id } : "skip"
    ) ?? [];
  if (held.length === 0) {
    return null;
  }
  return (
    <section
      aria-labelledby="held-ideas"
      className="bg-hover flex flex-col gap-3 rounded-xl px-4 py-3.5"
    >
      <div className="flex items-center gap-2">
        <HourglassMediumIcon
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
        <h2 className="min-w-0" id="held-ideas">
          <Text as="span" size="label" tone="muted">
            Waiting for the {org.name} team. Only you and they can see{" "}
            {held.length === 1 ? "this" : "these"}.
          </Text>
        </h2>
      </div>
      <ul className="flex flex-col gap-2.5">
        {held.map((idea) => (
          <li className="flex items-baseline gap-4" key={idea._id}>
            <div className="min-w-0 flex-1">
              <Text as="p" className="truncate" weight="medium">
                {idea.title}
              </Text>
              {idea.excerpt ? (
                <Text as="p" className="truncate" size="label" tone="muted">
                  {idea.excerpt}
                </Text>
              ) : null}
            </div>
            <RelativeAge at={idea.createdAt} />
          </li>
        ))}
      </ul>
    </section>
  );
}
