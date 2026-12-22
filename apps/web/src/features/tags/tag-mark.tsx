import { cn } from "@ctrl-ui/react/lib/cn";
import { getTagSwatchClass } from "@/lib/tag-colors";

interface TagMarkProps {
  tag: { color: string; icon?: string; name: string };
}

/** The colour or emoji of a tag, then its name. */
export function TagMark({ tag }: TagMarkProps) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {tag.icon ? (
        <span aria-hidden="true">{tag.icon}</span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "size-2 shrink-0 rounded-full border",
            getTagSwatchClass(tag.color)
          )}
        />
      )}
      <span className="truncate">{tag.name}</span>
    </span>
  );
}
