import { cn } from "@ctrl-ui/react/lib/cn";
import { Meter, MeterIndicator, MeterTrack } from "@ctrl-ui/react/ui/meter";

/** Even one answer out of thousands leaves a mark. */
const SMALLEST_VISIBLE = 0.012;

const TONE_CLASS = {
  neutral: "[--cui-range-indicator-background:var(--mark-neutral)]",
  olive: "[--cui-range-indicator-background:var(--olive)]",
  soft: "[--cui-range-indicator-background:var(--mark-soft)]",
  slow: "[--cui-range-indicator-background:var(--mark-slow)]",
} as const;

export type TrackTone = keyof typeof TONE_CLASS;

interface ShareTrackProps {
  /** 8px beside a scale, 6px under a label. */
  size?: "large" | "small";
  tone: TrackTone;
  /** From 0 to 1. */
  value: number;
}

/** How much of the whole. The number is always written next to it. */
export function ShareTrack({ size = "small", tone, value }: ShareTrackProps) {
  return (
    <div aria-hidden="true" className="w-full min-w-0">
      <Meter
        className={cn(
          "w-full [--cui-range-track-background:var(--pill)]",
          size === "large"
            ? "[--cui-range-track-size:0.5rem]"
            : "[--cui-range-track-size:0.375rem]",
          TONE_CLASS[tone]
        )}
        max={1}
        value={value > 0 ? Math.max(value, SMALLEST_VISIBLE) : 0}
      >
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </Meter>
    </div>
  );
}
