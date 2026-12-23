import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { RowCard } from "@/components/list/rows/row-card";

interface WorkSectionProps {
  children: React.ReactNode;
  /** Said in place of the rows. */
  emptyLine: string;
  isEmpty: boolean;
  note: string;
  title: string;
}

/** A titled list of the right column, with its rule at the end of the line. */
export function WorkSection({
  children,
  emptyLine,
  isEmpty,
  note,
  title,
}: WorkSectionProps) {
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Heading level={2} size="body" weight="semibold">
          {title}
        </Heading>
        <Text size="caption" tone="muted">
          {note}
        </Text>
      </div>
      {isEmpty ? (
        <div className="bg-well rounded-xl px-4 py-3.5">
          <Text as="p" className="text-pretty" size="label" tone="muted">
            {emptyLine}
          </Text>
        </div>
      ) : (
        <RowCard label={title}>{children}</RowCard>
      )}
    </section>
  );
}

interface WorkRowProps {
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
}

/** A row that opens a request. Its link covers the row. */
export function WorkRow({ children, className }: WorkRowProps) {
  return (
    <li className="hover:bg-hover has-[a:focus-visible]:outline-ring relative isolate -outline-offset-2 transition-colors duration-(--duration-fast) has-[a:focus-visible]:outline-2 motion-reduce:transition-none">
      <div className={className}>{children}</div>
    </li>
  );
}
