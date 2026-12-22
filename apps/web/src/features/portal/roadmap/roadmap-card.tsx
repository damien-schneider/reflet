import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { CommentCount } from "@/features/portal/ideas/list/idea-row";
import { IdeaVote } from "@/features/portal/ideas/vote/idea-vote";
import type { PhaseIdea } from "@/features/portal/roadmap/roadmap-phases";

/** One idea on the roadmap. The card opens it, the arrow votes for it. */
export function RoadmapCard({
  href,
  idea,
  stageName,
}: PhaseIdea & { href: string }) {
  return (
    <li className="bg-card shadow-raised has-[a:focus-visible]:outline-ring hover:shadow-floating relative flex flex-col gap-1.5 rounded-xl px-4 pt-3.5 pb-2.5 transition-shadow duration-(--duration-fast) has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2">
      {stageName ? (
        <StageIcon label={stageName} status={idea.semanticStatus} />
      ) : null}
      <h3>
        <Link
          className="outline-none after:absolute after:inset-0 after:rounded-[inherit]"
          href={href}
        >
          <Text
            as="span"
            className="line-clamp-3 text-pretty break-words"
            size="heading-4"
            weight="medium"
          >
            {idea.title}
          </Text>
        </Link>
      </h3>
      {idea.excerpt ? (
        <Text
          as="p"
          className="line-clamp-2 text-pretty break-words"
          size="label"
          tone="muted"
        >
          {idea.excerpt}
        </Text>
      ) : null}
      <div className="flex min-h-8 items-center justify-between gap-4">
        <IdeaVote
          className="relative z-1 -ms-2.5 pointer-coarse:min-h-11"
          direction="horizontal"
          idea={idea}
          size="sm"
        />
        {idea.commentCount > 0 ? (
          <CommentCount count={idea.commentCount} />
        ) : null}
      </div>
    </li>
  );
}
