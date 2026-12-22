import { Text } from "@ctrl-ui/react/ui/typography";
import { ChatCircleIcon, PushPinIcon } from "@phosphor-icons/react/ssr";
import type { PortalIdea } from "@reflet/backend/convex/feedback/portal_idea";
import Link from "next/link";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { IdeaVote } from "@/features/portal/ideas/vote/idea-vote";
import { wordFor } from "@/lib/count-words";

/** Somebody without an account wrote it, and we keep their address to us. */
const authorName = ({ author }: Pick<PortalIdea, "author">): string =>
  author.name ?? "Someone";

export function CommentCount({ count }: { count: number }) {
  return (
    <span className="text-muted-foreground flex items-center gap-1.5">
      <ChatCircleIcon aria-hidden="true" className="size-4 shrink-0" />
      <Text as="span" numeric size="label">
        {count}
        <span className="sr-only">
          {` ${wordFor(count, "comment", "comments")}`}
        </span>
      </Text>
    </span>
  );
}

function IdeaText({ href, idea }: { href: string; idea: PortalIdea }) {
  const name = authorName(idea);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <h2 className="flex min-w-0 items-center gap-2">
        {idea.isPinned ? (
          <PushPinIcon
            aria-label="Pinned"
            className="text-muted-foreground size-4 shrink-0"
          />
        ) : null}
        <Link
          className="min-w-0 outline-none after:absolute after:inset-0 after:rounded-lg"
          href={href}
        >
          <Text
            as="span"
            className="line-clamp-2 sm:line-clamp-1"
            size="body-lg"
            weight="medium"
          >
            {idea.title}
          </Text>
        </Link>
      </h2>
      <div className="flex min-w-0 items-center gap-2 max-sm:hidden">
        <PersonAvatar
          person={{ avatarUrl: idea.author.image, email: null, name }}
          size={20}
        />
        <Text as="p" className="truncate" size="label" tone="muted">
          <span className="sr-only">{name} wrote: </span>
          {idea.excerpt || name}
        </Text>
      </div>
    </div>
  );
}

/** One idea. The whole row opens it, the tile votes for it. */
export function IdeaRow({ href, idea }: { href: string; idea: PortalIdea }) {
  return (
    <li className="has-[a:focus-visible]:outline-ring relative flex items-center gap-3 rounded-lg py-(--portal-spacing) transition-colors duration-(--duration-fast) has-[a:focus-visible]:outline-2 sm:gap-(--portal-spacing)">
      <IdeaVote className="relative z-1 shrink-0" idea={idea} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-6">
        <IdeaText href={href} idea={idea} />
        <div className="flex items-center gap-4 sm:gap-6">
          <StageIcon
            className="sm:w-30"
            label={idea.stage?.name}
            status={idea.semanticStatus}
          />
          <span className="sm:w-12">
            <CommentCount count={idea.commentCount} />
          </span>
          <RelativeAge
            at={idea.createdAt}
            className="w-11 text-end whitespace-nowrap max-sm:hidden"
          />
        </div>
      </div>
    </li>
  );
}
