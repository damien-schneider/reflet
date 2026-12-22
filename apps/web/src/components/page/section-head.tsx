import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";

const LEVEL = { h2: 2, h3: 3, h4: 4 } as const;

interface SectionHeadProps {
  actions?: React.ReactNode;
  as?: keyof typeof LEVEL;
  /** A number, or a few words that qualify the title, e.g. "newest first". */
  count?: number | string;
  /** One sentence under the title. */
  hint?: React.ReactNode;
  /** Ties a list or a group to its title with `aria-labelledby`. */
  id?: string;
  title: React.ReactNode;
}

export function SectionHead({
  actions,
  as = "h2",
  count,
  hint,
  id,
  title,
}: SectionHeadProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div className={cn("min-w-0 flex-1", hint ? "basis-60" : "basis-40")}>
        <div className="flex min-h-7.5 flex-wrap items-center gap-x-2.5">
          <Heading id={id} level={LEVEL[as]} size="heading-3">
            {title}
          </Heading>
          {count === undefined ? null : (
            <Text as="span" size="label" tone="muted">
              {count}
            </Text>
          )}
        </div>
        {hint ? (
          <Text as="p" className="max-w-prose" size="label" tone="muted">
            {hint}
          </Text>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  );
}
