import { cn } from "@ctrl-ui/react/lib/cn";
import type { SetupProgress } from "@/features/onboarding/hooks/use-setup-progress";

const RADIUS = 7.4;
const LENGTH = 2 * Math.PI * RADIUS;

interface SetupRingProps extends Pick<SetupProgress, "done" | "total"> {
  /** Size only. */
  className?: string;
}

/** A ring that fills with every step. The control around it says it in words. */
export function SetupRing({ className, done, total }: SetupRingProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-5 -rotate-90", className)}
      fill="none"
      focusable="false"
      viewBox="0 0 20 20"
    >
      <circle
        cx="10"
        cy="10"
        r={RADIUS}
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2"
      />
      <circle
        className="transition-[stroke-dashoffset] duration-320 ease-out motion-reduce:transition-none"
        cx="10"
        cy="10"
        r={RADIUS}
        stroke="currentColor"
        strokeDasharray={LENGTH}
        strokeDashoffset={LENGTH * (1 - done / total)}
        strokeLinecap="round"
        strokeWidth="2"
      />
    </svg>
  );
}
