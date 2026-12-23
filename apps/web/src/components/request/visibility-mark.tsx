import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { HourglassMediumIcon, LockSimpleIcon } from "@phosphor-icons/react/ssr";

const MARKS = {
  team_only: {
    Icon: LockSimpleIcon,
    iconClass: "text-muted-foreground",
    label: "Team only",
    tone: "muted",
  },
  waiting_approval: {
    Icon: HourglassMediumIcon,
    iconClass: "text-ochre",
    label: "Waiting for approval",
    tone: "warning",
  },
} as const;

interface VisibilityMarkProps {
  className?: string;
  showLabel?: boolean;
  /** Public requests carry no mark: that is the normal case. */
  visibility: keyof typeof MARKS;
}

export function VisibilityMark({
  className,
  showLabel = true,
  visibility,
}: VisibilityMarkProps) {
  const { Icon, iconClass, label, tone } = MARKS[visibility];
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1.5", className)}
    >
      <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", iconClass)} />
      {showLabel ? (
        <Text as="span" size="label" tone={tone} weight="medium">
          {label}
        </Text>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
