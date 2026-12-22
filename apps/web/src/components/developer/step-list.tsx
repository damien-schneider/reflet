import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { Check } from "@phosphor-icons/react";

export interface Step {
  /** What to do it with: a prompt, a command, a live check. */
  content?: React.ReactNode;
  id: string;
  isDone?: boolean;
  /** One or two sentences under the title. */
  line?: React.ReactNode;
  title: string;
}

/** `sm` for a list beside a preview, `md` when the steps are the page. */
const SIZE = {
  md: { mark: "size-7", number: "label", row: "sm:gap-5", title: "heading-3" },
  sm: { mark: "size-6", number: "caption", row: "", title: "body" },
} as const;

type StepListSize = keyof typeof SIZE;

interface StepMarkProps {
  isDone: boolean;
  number: number;
  size: StepListSize;
}

function StepMark({ isDone, number, size }: StepMarkProps) {
  return (
    <span
      className={cn(
        "ease-standard flex shrink-0 items-center justify-center rounded-sm transition-colors duration-(--duration-slow) motion-reduce:transition-none",
        SIZE[size].mark,
        isDone ? "bg-olive-soft/40 text-brand-text" : "bg-pill"
      )}
    >
      {isDone ? (
        <>
          <Check
            aria-hidden="true"
            className="animate-in zoom-in-50 fade-in size-4 duration-300 motion-reduce:animate-none"
            weight="bold"
          />
          <span className="sr-only">Done</span>
        </>
      ) : (
        <Text
          aria-hidden="true"
          size={SIZE[size].number}
          tone="muted"
          weight="semibold"
        >
          {number}
        </Text>
      )}
    </span>
  );
}

interface StepListProps {
  /** Layout only. */
  className?: string;
  size?: StepListSize;
  steps: readonly Step[];
}

/** Numbered setup steps. A step ticks itself when the app sees it happen. */
export function StepList({ className, size = "md", steps }: StepListProps) {
  return (
    <ol className={cn("flex flex-col gap-7.5", className)}>
      {steps.map((step, index) => (
        <li
          className={cn("flex gap-3.5", SIZE[size].row)}
          data-done={step.isDone ? "true" : undefined}
          key={step.id}
        >
          <StepMark
            isDone={Boolean(step.isDone)}
            number={index + 1}
            size={size}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-col gap-1 pt-0.5">
              <Heading level={2} size={SIZE[size].title} weight="semibold">
                {step.title}
              </Heading>
              {step.line ? (
                <Text as="p" className="text-pretty" size="label" tone="muted">
                  {step.line}
                </Text>
              ) : null}
            </div>
            {step.content}
          </div>
        </li>
      ))}
    </ol>
  );
}
