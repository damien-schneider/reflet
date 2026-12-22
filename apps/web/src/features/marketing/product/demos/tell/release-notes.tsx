import { cn } from "@ctrl-ui/react/lib/cn";
import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import { Text } from "@ctrl-ui/react/ui/typography";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { RELEASE_NOTES } from "@/features/marketing/product/demos/tell/release-example";

const WRITING_CLASS =
  "transition-[opacity,translate] duration-(--duration-slow) ease-emphasized motion-reduce:transition-none";

interface ReleaseNotesProps {
  isPublished: boolean;
  onLinkedChange: (requestId: string, isLinked: boolean) => void;
  unlinkedIds: readonly string[];
  /** How many lines are on the page. The rest is still being written. */
  written: number;
}

/** The draft, line by line, each with the request it answers. */
export function ReleaseNotes({
  isPublished,
  onLinkedChange,
  unlinkedIds,
  written,
}: ReleaseNotesProps) {
  return (
    <ul className="flex flex-col gap-5">
      {RELEASE_NOTES.map(({ pullRequest, request, text }, index) => {
        const isLinked = request !== null && !unlinkedIds.includes(request.id);
        return (
          <li
            className={cn(
              "flex flex-col gap-1.5",
              WRITING_CLASS,
              index >= written && "translate-y-1.5 opacity-0"
            )}
            key={pullRequest}
          >
            <span className="text-prose flex gap-2.5">
              <Text aria-hidden="true">•</Text>
              <Text className="text-pretty">{text}</Text>
            </span>
            {request ? (
              <label
                className="hover:bg-hover ml-2 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-2 sm:min-h-9"
                htmlFor={`answers-${request.id}`}
              >
                <Checkbox
                  checked={isLinked}
                  disabled={isPublished}
                  id={`answers-${request.id}`}
                  onCheckedChange={(next) => onLinkedChange(request.id, next)}
                />
                <Text
                  className="min-w-0 flex-1 text-pretty"
                  size="label"
                  tone={isLinked ? "foreground" : "muted"}
                >
                  Answers “{request.title}”
                </Text>
                <StageGlyph
                  className="shrink-0"
                  showLabel={false}
                  status={isPublished && isLinked ? "completed" : "in_progress"}
                />
              </label>
            ) : (
              <Text className="ml-4.5" size="caption" tone="muted">
                From #{pullRequest}. Nobody asked for it.
              </Text>
            )}
          </li>
        );
      })}
    </ul>
  );
}
