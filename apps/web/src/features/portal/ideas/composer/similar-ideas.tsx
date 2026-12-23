"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import type { PortalIdea } from "@reflet/backend/convex/feedback/portal_idea";
import Link from "next/link";
import { useState } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { IdeaVote } from "@/features/portal/ideas/vote/idea-vote";
import type { Portal } from "@/features/portal/lib/portal-request";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSideQuery } from "@/hooks/use-side-query";
import { countOf } from "@/lib/count-words";

const PAUSE_MS = 250;
const MIN_LETTERS = 3;

/** The last matches stay while the next letters are looked up. */
const useSimilar = (organizationId: Portal["org"]["_id"], title: string) => {
  const settled = useDebouncedValue(title.trim(), PAUSE_MS);
  const isLongEnough = settled.length >= MIN_LETTERS;
  const { data: found } = useSideQuery(
    api.feedback.portal.similarIdeas,
    isLongEnough ? { organizationId, title: settled } : "skip"
  );
  const [kept, setKept] = useState<readonly PortalIdea[]>([]);
  if (found && found !== kept) {
    setKept(found);
  }
  return isLongEnough && title.trim() !== "" ? (found ?? kept) : [];
};

/** Voting for the same wish beats writing it down twice. */
export function SimilarIdeas({
  portal: { links, org },
  title,
}: {
  portal: Portal;
  title: string;
}) {
  const ideas = useSimilar(org._id, title);
  const count = ideas.length;
  return (
    <section aria-label="Ideas like yours">
      <p className="sr-only" role="status">
        {count === 0 ? "" : `${countOf(count, "similar idea")} on the board`}
      </p>
      {count === 0 ? null : (
        <div className="motion-safe:animate-in motion-safe:fade-in-0 border-line flex flex-col gap-1 border-t px-4 pt-3 pb-2">
          <Text as="p" size="label" tone="muted">
            Is it one of these? Vote for it instead.
          </Text>
          <ul className="flex flex-col">
            {ideas.map((idea) => (
              <li
                className="relative -mx-2 flex min-h-12 items-center gap-2 rounded-lg px-0.5"
                key={idea._id}
              >
                <IdeaVote
                  className="relative z-1 min-w-16 shrink-0 pointer-coarse:min-h-11"
                  direction="horizontal"
                  idea={idea}
                  size="sm"
                />
                <Link
                  className="min-w-0 flex-1 outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2"
                  href={links.idea(idea._id)}
                >
                  <Text as="span" className="block truncate" weight="medium">
                    {idea.title}
                  </Text>
                </Link>
                <StageIcon
                  className="shrink-0 pe-2 max-sm:hidden"
                  label={idea.stage?.name}
                  status={idea.semanticStatus}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
