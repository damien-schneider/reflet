import { cn } from "@ctrl-ui/react/lib/cn";
import { RefletMark } from "@/components/brand/reflet-mark";
import { WORDMARK_PATH } from "@/components/brand/reflet-paths";

const SIZES = {
  md: { gap: "gap-2", mark: "size-6", word: "h-4 w-12" },
  sm: { gap: "gap-1.5", mark: "size-4", word: "h-3.25 w-9.75" },
} as const;

interface RefletLockupProps {
  className?: string;
  /** Small for a signature under somebody else's page. */
  size?: keyof typeof SIZES;
}

/** Mark and word, drawn as artwork so the logo never waits for a font. */
export function RefletLockup({ className, size = "md" }: RefletLockupProps) {
  const { gap, mark, word } = SIZES[size];
  return (
    <span className={cn("inline-flex items-center", gap, className)}>
      <RefletMark className={mark} />
      <svg
        aria-hidden="true"
        className={cn("fill-foreground", word)}
        viewBox="0 0 48 16"
      >
        <path d={WORDMARK_PATH} />
      </svg>
      <span className="sr-only">Reflet</span>
    </span>
  );
}
