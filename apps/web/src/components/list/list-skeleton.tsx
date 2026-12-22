import { cn } from "@ctrl-ui/react/lib/cn";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import type { TypeSize } from "@ctrl-ui/react/ui/typography";
import { Text } from "@ctrl-ui/react/ui/typography";

/** Uneven like real titles, and the same on every render. */
const TITLE_WIDTHS = ["w-56", "w-72", "w-48", "w-64", "w-40"] as const;
const LINE_WIDTHS = ["w-80", "w-64", "w-96", "w-72", "w-56"] as const;

const DEFAULT_ROWS = 5;

interface RowProps {
  index: number;
}

function pickWidth(widths: readonly string[], index: number) {
  return cn("max-w-full", widths[index % widths.length]);
}

/** As tall as the text it stands for, so the row keeps its height. */
function LineSkeleton({ size, width }: { size: TypeSize; width: string }) {
  return (
    <Text as="div" className="flex h-lh items-center" size={size}>
      <Skeleton className={cn(size === "label" ? "h-2" : "h-2.5", width)} />
    </Text>
  );
}

function RequestRow({ index }: RowProps) {
  return (
    <div className="flex items-center gap-5 px-4 py-3.5">
      <Skeleton className="h-3 w-10 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <LineSkeleton size="heading-4" width={pickWidth(TITLE_WIDTHS, index)} />
        <LineSkeleton size="label" width={pickWidth(LINE_WIDTHS, index)} />
      </div>
      <Skeleton className="h-1.5 w-37.5 shrink-0 max-sm:hidden" />
    </div>
  );
}

function MessageRow({ index }: RowProps) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <Skeleton className="size-8 shrink-0" shape="circle" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <LineSkeleton size="body" width="w-28 max-w-full" />
        <LineSkeleton size="label" width={pickWidth(TITLE_WIDTHS, index)} />
      </div>
    </div>
  );
}

function TableRow({ index }: RowProps) {
  return (
    <div className="border-line flex items-center gap-6 border-b px-4 py-3.5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <LineSkeleton size="body" width={pickWidth(TITLE_WIDTHS, index)} />
      </div>
      <Skeleton className="h-2 w-24 shrink-0" />
      <Skeleton className="h-2 w-16 shrink-0 max-sm:hidden" />
    </div>
  );
}

const ROWS = { message: MessageRow, request: RequestRow, table: TableRow };

interface ListSkeletonProps {
  /** Layout only. */
  className?: string;
  /** What is loading, for a screen reader: "Loading requests". */
  label: string;
  rows?: number;
  /** Matches the row that will take its place, so nothing moves. */
  shape: keyof typeof ROWS;
}

export function ListSkeleton({
  className,
  label,
  rows = DEFAULT_ROWS,
  shape,
}: ListSkeletonProps) {
  const Row = ROWS[shape];

  return (
    <div
      className={cn(
        "animate-in fade-in fill-mode-backwards flex flex-col delay-100 duration-200 motion-reduce:animate-none",
        className
      )}
      data-shape={shape}
      role="status"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => `row-${index}`).map(
        (key, index) => (
          <Row index={index} key={key} />
        )
      )}
    </div>
  );
}
