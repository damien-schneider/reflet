import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import { Flag } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

export type StepBadgeValue = "ending" | number;

/** The circle on the path: the number of the step, or a flag at the end. */
export function StepBadge({ value }: { value: StepBadgeValue }) {
  if (value === "ending") {
    return (
      <span className="bg-olive flex size-6.5 shrink-0 items-center justify-center rounded-full">
        <Flag
          aria-hidden="true"
          className="text-background size-3.25"
          weight="fill"
        />
      </span>
    );
  }
  return (
    <span className="bg-pill flex size-6.5 shrink-0 items-center justify-center rounded-full">
      <Text as="span" numeric size="caption" tone="muted" weight="medium">
        <span className="sr-only">Step </span>
        {value}
      </Text>
    </span>
  );
}

const LAYOUT_CLASS = {
  beside: {
    body: "gap-6 lg:flex-row lg:gap-12",
    spaceBelow: "pb-14 lg:pb-16",
    words: "gap-2.5 lg:w-66 lg:shrink-0",
  },
  stacked: { body: "gap-3", spaceBelow: "pb-9", words: "gap-1.5" },
} as const;

interface SurveyStepProps {
  badge: StepBadgeValue;
  /** The picture, or the answer, beside the words. */
  children?: ReactNode;
  /** Anchor for links that point at this step. */
  id?: string;
  isLast?: boolean;
  kind: string;
  kindIcon?: Icon;
  /** "stacked" puts everything in one column, for reading rather than comparing. */
  layout?: keyof typeof LAYOUT_CLASS;
  /** Under the title: a figure, what it means, who is behind it. */
  summary?: ReactNode;
  title: string;
}

/** One stop on the path a survey takes people along. */
export function SurveyStep({
  badge,
  children,
  id,
  isLast = false,
  kind,
  kindIcon: KindIcon,
  layout = "beside",
  summary,
  title,
}: SurveyStepProps) {
  const { body, spaceBelow, words } = LAYOUT_CLASS[layout];
  return (
    <li
      className="flex scroll-mt-20 gap-4 outline-none md:gap-7.5"
      id={id}
      tabIndex={id ? -1 : undefined}
    >
      <div className="flex shrink-0 flex-col items-center gap-2">
        <StepBadge value={badge} />
        {isLast ? null : (
          <span aria-hidden="true" className="bg-line mb-0 w-px flex-1" />
        )}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col pt-0.75",
          body,
          isLast ? "pb-6" : spaceBelow
        )}
      >
        <div className={cn("flex min-w-0 flex-col", words)}>
          <div className="flex items-center gap-1.5">
            {KindIcon ? (
              <KindIcon
                aria-hidden="true"
                className="text-faint size-3.5 shrink-0"
              />
            ) : null}
            <Text as="p" size="caption" tone="muted" weight="medium">
              {kind}
            </Text>
          </div>
          <Heading
            className="wrap-anywhere"
            level={2}
            size="heading-4"
            weight="medium"
          >
            {title}
          </Heading>
          {summary}
        </div>
        {children ? <div className="min-w-0 flex-1">{children}</div> : null}
      </div>
    </li>
  );
}
