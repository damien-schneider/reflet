import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";

interface RowCardProps {
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
  /** Column names over the card. Each cell repeats its own for a screen reader. */
  head?: { columns: readonly string[]; gridClass: string };
  /** What the rows are, e.g. "Keys". */
  label: string;
}

/** A raised list of rows with a hairline between them. */
export function RowCard({ children, className, head, label }: RowCardProps) {
  return (
    <div className={className}>
      {head ? (
        <div
          aria-hidden="true"
          className={cn("gap-4 px-4 pb-2.5 max-md:hidden", head.gridClass)}
        >
          {head.columns.map((column) => (
            <Text key={column} size="caption" tone="muted" weight="medium">
              {column}
            </Text>
          ))}
        </div>
      ) : null}
      <ul
        aria-label={label}
        className="bg-card shadow-raised divide-line flex flex-col divide-y rounded-xl *:first:rounded-t-xl *:last:rounded-b-xl"
      >
        {children}
      </ul>
    </div>
  );
}

interface RowCellProps {
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
  /** Lifts a button or a switch over the press area of the row. */
  isControl?: boolean;
  /** The value says little alone: its name stays on a phone, without columns. */
  isNamed?: boolean;
  /** The column name, read out before the value. */
  label?: string;
}

export function RowCell({
  children,
  className,
  isControl = false,
  isNamed = false,
  label,
}: RowCellProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5",
        isControl && "relative z-1",
        className
      )}
    >
      {label ? (
        <Text className={isNamed ? "md:sr-only" : "sr-only"} tone="muted">
          {label}:{" "}
        </Text>
      ) : null}
      {children}
    </div>
  );
}

interface RowTitleProps {
  /** A mark after the title, e.g. "New". */
  badge?: React.ReactNode;
  /** Something that is turned off steps back. */
  isQuiet?: boolean;
  sub?: React.ReactNode;
  title: string;
}

/** The first cell: a name and what to know about it, on two lines. */
export function RowTitle({ badge, isQuiet, sub, title }: RowTitleProps) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="flex min-w-0 items-center gap-2">
        <Text
          className="truncate"
          title={title}
          tone={isQuiet ? "muted" : "foreground"}
          weight="medium"
        >
          {title}
        </Text>
        {badge}
      </span>
      {sub ? (
        <Text className="truncate" size="caption" tone="muted">
          {sub}
        </Text>
      ) : null}
    </span>
  );
}
