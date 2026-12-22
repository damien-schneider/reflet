import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { MarkdownRenderer } from "@/components/ui/tiptap/markdown-renderer";
import { ReleaseMeta } from "@/features/changelog/components/editor/release-meta";
import type { WrittenForRequest } from "@/features/changelog/lib/editor/announcement";
import type { ReleaseText } from "@/features/changelog/lib/editor/release-text";
import "@/components/ui/tiptap/page/page.css";

interface ReleaseArticleProps {
  plannedAt?: number | null;
  release: Doc<"releases"> | undefined;
  requests: readonly WrittenForRequest[];
  text: ReleaseText;
  version: string;
}

/** The release as customers read it. Team-only requests stay out of it. */
export function ReleaseArticle({
  plannedAt,
  release,
  requests,
  text,
  version,
}: ReleaseArticleProps) {
  const shown = requests.filter(({ isInternal }) => !isInternal);
  return (
    <article className="flex flex-col gap-5">
      <ReleaseMeta plannedAt={plannedAt} release={release} version={version} />
      <Heading
        className="text-pretty break-words"
        level={1}
        size="display"
        tone={text.title ? undefined : "muted"}
      >
        {text.title || "Untitled"}
      </Heading>
      {text.description ? (
        <div className="tiptap-page">
          <MarkdownRenderer content={text.description} />
        </div>
      ) : (
        <Text as="p" tone="muted">
          No text yet.
        </Text>
      )}
      {shown.length > 0 ? (
        <ul
          aria-label="Requests in this release"
          className="mt-2 flex flex-col"
        >
          {shown.map(({ id, title, voteCount }) => (
            <li className="flex min-h-11 items-center gap-3" key={id}>
              <Text
                className="min-w-0 flex-1 truncate"
                size="heading-4"
                title={title}
              >
                {title}
              </Text>
              <LiftMark count={voteCount} />
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
