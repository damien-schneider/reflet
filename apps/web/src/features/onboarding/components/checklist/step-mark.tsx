import { CheckCircle, CircleDashed, RadioButton } from "@phosphor-icons/react";
import type { SetupStepState } from "@/features/onboarding/lib/setup-steps";

const MARKS = {
  current: { className: "text-foreground", icon: RadioButton, text: "Next" },
  done: { className: "text-olive", icon: CheckCircle, text: "Done" },
  todo: { className: "text-muted-foreground", icon: CircleDashed, text: null },
} as const;

/** A tick, a dot for the one to do now, or a dashed ring. */
export function StepMark({ state }: { state: SetupStepState }) {
  const { className, icon: MarkIcon, text } = MARKS[state];
  return (
    <span className={className}>
      <MarkIcon aria-hidden="true" className="size-5" />
      {text ? <span className="sr-only">{text}: </span> : null}
    </span>
  );
}
