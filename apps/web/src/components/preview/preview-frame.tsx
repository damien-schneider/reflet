import { cn } from "@ctrl-ui/react/lib/cn";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";

interface PreviewFrameProps {
  /** Layout only. */
  className?: string;
  src: string;
  /** What the frame shows, for a screen reader. */
  title: string;
}

/**
 * A page of this site inside another one, the real thing and not a drawing.
 * The page paints over the skeleton once it is there. It keeps our origin:
 * without the session, a workspace that is still private is not found.
 */
export function PreviewFrame({ className, src, title }: PreviewFrameProps) {
  return (
    <div
      className={cn(
        "bg-background relative min-h-0 overflow-hidden rounded-2xl shadow-(--reflet-raised-shadow)",
        className
      )}
    >
      <div className="absolute inset-0 flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
      <iframe
        className="relative size-full border-0"
        sandbox="allow-forms allow-popups allow-same-origin allow-scripts"
        src={src}
        title={title}
      />
    </div>
  );
}
