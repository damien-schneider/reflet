import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { StageStatus } from "@/lib/stage";
import { phaseOf, stageLabel } from "@/lib/stage";

const SEGMENTS = [1, 2, 3, 4] as const;

const LIT_CLASS: Record<StageStatus, string> = {
  closed: "bg-line",
  completed: "bg-olive",
  in_progress: "bg-primary",
  open: "bg-line",
  planned: "bg-primary",
  under_review: "bg-faint",
};

const SIZE_CLASS = {
  md: { gap: "gap-0.5", segment: "h-1 w-[9px]" },
  sm: { gap: "gap-px", segment: "h-[3px] w-1.5" },
} as const;

/** Stages where nothing is happening read quieter than the rest. */
const QUIET_STATUSES: ReadonlySet<StageStatus> = new Set(["closed", "open"]);

interface StageGlyphProps {
  className?: string;
  /** The workspace's own name for the stage. */
  label?: string;
  showLabel?: boolean;
  size?: keyof typeof SIZE_CLASS;
  status: StageStatus;
}

export function StageGlyph({
  className,
  label,
  showLabel = true,
  size = "md",
  status,
}: StageGlyphProps) {
  const name = label ?? stageLabel(status);
  const phase = phaseOf(status);
  const isClosed = status === "closed";
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex shrink-0 items-center",
          SIZE_CLASS[size].gap
        )}
        data-phase={phase}
      >
        {SEGMENTS.map((segment) => (
          <span
            className={cn(
              "ease-standard rounded-[2px] transition-colors duration-(--duration-slow) motion-reduce:transition-none",
              SIZE_CLASS[size].segment,
              segment <= phase ? LIT_CLASS[status] : "bg-line"
            )}
            key={segment}
          />
        ))}
        {isClosed ? (
          <span className="bg-muted-foreground absolute inset-x-0 top-1/2 h-px -translate-y-1/2" />
        ) : null}
      </span>
      {showLabel ? (
        <Text
          as="span"
          className="truncate"
          size="label"
          tone={QUIET_STATUSES.has(status) ? "muted" : "foreground"}
        >
          {name}
        </Text>
      ) : (
        <span className="sr-only">{name}</span>
      )}
    </span>
  );
}
