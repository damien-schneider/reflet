import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRightIcon, LinkSimpleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { LiftMark } from "@/components/request/vote/lift-mark";

export interface ReleasedIdea {
  id: string;
  title: string;
  voteCount: number;
}

interface ReleaseIdeasProps {
  hrefOf: (id: string) => string;
  ideas: readonly ReleasedIdea[];
  release: string;
}

/** The ideas a release answers, and how many people wanted them. */
export function ReleaseIdeas({ hrefOf, ideas, release }: ReleaseIdeasProps) {
  return ideas.length === 0 ? null : (
    <ul
      aria-label={`Ideas shipped in ${release}`}
      className="flex flex-col gap-1.5 sm:gap-0"
    >
      {ideas.map(({ id, title, voteCount }) => (
        <li
          className="group/idea max-sm:bg-card max-sm:shadow-raised has-[a:focus-visible]:outline-ring relative flex min-h-11 items-center gap-3 rounded-xl has-[a:focus-visible]:outline-2 max-sm:min-h-13 max-sm:px-3.5"
          key={id}
        >
          <LinkSimpleIcon
            aria-hidden="true"
            className="text-muted-foreground size-4.5 shrink-0"
          />
          <Link
            className="min-w-0 flex-1 outline-none after:absolute after:inset-0"
            href={hrefOf(id)}
          >
            <Text
              as="span"
              className="line-clamp-2 break-words"
              weight="medium"
            >
              {title}
            </Text>
          </Link>
          <LiftMark className="shrink-0" count={voteCount} />
          <ArrowUpRightIcon
            aria-hidden="true"
            className="text-muted-foreground ease-standard size-4 shrink-0 transition-transform duration-(--duration-fast) group-hover/idea:translate-x-0.5 group-hover/idea:-translate-y-0.5 motion-reduce:transition-none"
          />
        </li>
      ))}
    </ul>
  );
}
