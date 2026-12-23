"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { HourglassMediumIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import Link from "next/link";
import { RelativeAge } from "@/components/list/relative-age";
import { Notice } from "@/components/state/notice";
import { firstCheck } from "@/features/portal/ideas/composer/first-check";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { useSideQuery } from "@/hooks/use-side-query";
import { wordFor } from "@/lib/count-words";

/** Says where the idea is, and says so again once it is on the board. */
function WhereItIs({ id, portal }: { id: Id<"feedback">; portal: Portal }) {
  const { data: idea } = useSideQuery(api.feedback.queries.get, { id });
  if (!idea?.isApproved) {
    return <Notice>{firstCheck(portal.org).after}</Notice>;
  }
  return (
    <Notice
      action={
        <ButtonLink
          render={<Link href={portal.links.idea(id)} />}
          size="sm"
          variant="surface"
        >
          Open it
        </ButtonLink>
      }
    >
      Your idea is on the board.
    </Notice>
  );
}

export function PostedNote({
  portal,
  postedId,
}: {
  portal: Portal;
  postedId: Id<"feedback"> | null;
}) {
  return (
    <div role="status">
      {postedId ? <WhereItIs id={postedId} portal={portal} /> : null}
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
  const { data: held = [] } = useSideQuery(
    api.feedback.portal.listMyHeldIdeas,
    viewer.kind === "person" ? { organizationId: org._id } : "skip"
  );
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
            Not on the board yet. Only you and the {org.name} team can see{" "}
            {wordFor(held.length, "this", "these")}.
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
