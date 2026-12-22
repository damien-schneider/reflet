import { cn } from "@ctrl-ui/react/lib/cn";
import { RefletMark } from "@/components/brand/reflet-mark";
import { WORDMARK_PATH } from "@/components/brand/reflet-paths";

/** Mark and word, drawn as artwork so the logo never waits for a font. */
export function RefletLockup({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <RefletMark />
      <svg
        aria-hidden="true"
        className="fill-foreground h-4 w-12"
        viewBox="0 0 48 16"
      >
        <path d={WORDMARK_PATH} />
      </svg>
      <span className="sr-only">Reflet</span>
    </span>
  );
}
