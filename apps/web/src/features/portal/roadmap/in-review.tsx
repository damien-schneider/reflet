import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useId } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { CommentCount } from "@/features/portal/ideas/list/idea-row";
import { IdeaVote } from "@/features/portal/ideas/vote/idea-vote";
import type { PortalLinks } from "@/features/portal/lib/portal-links";
import type {
  Roadmap,
  RoadmapIdea,
} from "@/features/portal/roadmap/roadmap-phases";

function InReviewRow({ href, idea }: { href: string; idea: RoadmapIdea }) {
  return (
    <li className="has-[a:focus-visible]:outline-ring relative flex min-h-11 items-center gap-4 rounded-md has-[a:focus-visible]:outline-2">
      <Link
        className="min-w-0 flex-1 outline-none after:absolute after:inset-0"
        href={href}
      >
        <Text
          as="span"
          className="line-clamp-2 break-words"
          size="heading-4"
          weight="medium"
        >
          {idea.title}
        </Text>
      </Link>
      <IdeaVote
        className="relative z-1 pointer-coarse:min-h-11"
        direction="horizontal"
        idea={idea}
        size="sm"
      />
      <span className="flex w-10 justify-end">
        {idea.commentCount > 0 ? (
          <CommentCount count={idea.commentCount} />
        ) : null}
      </span>
    </li>
  );
}

/** What could come next. Votes count most here. */
export function InReview({
  inReview: { items, total },
  links,
}: Pick<Roadmap, "inReview"> & { links: PortalLinks }) {
  const id = useId();
  if (items.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHead
        actions={
          <ButtonLink
            className="-me-2.5"
            render={<Link href={links.home} />}
            variant="quiet"
          >
            View feedback
            <ArrowUpRightIcon aria-hidden="true" />
          </ButtonLink>
        }
        count={total}
        id={id}
        title="Still in review"
      />
      <ul className="flex flex-col">
        {items.map((idea) => (
          <InReviewRow href={links.idea(idea._id)} idea={idea} key={idea._id} />
        ))}
      </ul>
    </section>
  );
}
