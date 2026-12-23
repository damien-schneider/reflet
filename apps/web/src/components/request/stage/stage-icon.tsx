import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CheckCircleIcon,
  CircleDashedIcon,
  CircleIcon,
  XCircleIcon,
} from "@phosphor-icons/react/ssr";
import type { ComponentType } from "react";
import type { StageStatus } from "@/lib/stage";
import { stageLabel } from "@/lib/stage";

interface GlyphProps {
  className?: string;
}

function HalfDisc({ className }: GlyphProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path
        d="M8 0.6a7.4 7.4 0 1 1-0.001 0z m0 1.6a5.8 5.8 0 0 0 0 11.6z"
        fillRule="evenodd"
      />
    </svg>
  );
}

function CircleDot({ className }: GlyphProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 16 16"
    >
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" />
      <circle cx="8" cy="8" fill="currentColor" r="2.5" />
    </svg>
  );
}

const STATUS_ICONS: Record<
  StageStatus,
  { Icon: ComponentType<GlyphProps>; tone: string }
> = {
  closed: { Icon: XCircleIcon, tone: "text-muted-foreground" },
  completed: { Icon: CheckCircleIcon, tone: "text-olive" },
  in_progress: { Icon: HalfDisc, tone: "text-ochre" },
  open: { Icon: CircleIcon, tone: "text-muted-foreground" },
  planned: { Icon: CircleDot, tone: "text-foreground" },
  under_review: { Icon: CircleDashedIcon, tone: "text-muted-foreground" },
};

interface StageIconProps {
  className?: string;
  /** Null where the name stands beside it already, so it is read once. */
  label?: string | null;
  /** "wide" writes the label only where the container has room for it. */
  showLabel?: boolean | "wide";
  status: StageStatus;
}

/** The round mark for lanes and portal rows, where four segments are too much. */
export function StageIcon({
  className,
  label,
  showLabel = true,
  status,
}: StageIconProps) {
  const name = label === undefined ? stageLabel(status) : label;
  const { Icon, tone } = STATUS_ICONS[status];
  const isWritten = showLabel === true;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <Icon aria-hidden="true" className={cn("size-4 shrink-0", tone)} />
      {name === null ? null : (
        <span
          className={cn(
            !isWritten && "sr-only",
            showLabel === "wide" && "@sm:not-sr-only",
            "min-w-0"
          )}
        >
          <Text
            as="span"
            className="block truncate"
            size="label"
            weight="medium"
          >
            {name}
          </Text>
        </span>
      )}
    </span>
  );
}
