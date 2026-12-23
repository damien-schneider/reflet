import { SignalDot } from "@/features/dashboard/components/signal/signal-dot";
import type { SignalTone } from "@/features/dashboard/lib/navigation/waiting";

/**
 * An icon with a dot at its corner. A menu button cuts off what leaves its
 * direct spans, so the outer one has no box.
 */
export function SignalMark({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone?: SignalTone;
}) {
  return (
    <span className="contents">
      <span className="relative">
        {children}
        {tone ? (
          <SignalDot className="absolute -end-0.75 -top-0.75" tone={tone} />
        ) : null}
      </span>
    </span>
  );
}
