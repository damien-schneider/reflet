import { cn } from "@ctrl-ui/react/lib/cn";
import type {
  UptimeDay,
  UptimeDayKind,
} from "@/components/status/uptime/uptime-days";
import { markHeightOf } from "@/components/status/uptime/uptime-days";

const STRIP_HEIGHT = 24;
const MIDDLE = STRIP_HEIGHT / 2;
const MARK_WIDTH = 4;
/** Rounding can push the last dot just past the end of its line, where it is not drawn. */
const LAST_DOT_ROOM = 0.01;

const DOT_CLASS: Record<UptimeDayKind, string> = {
  down: "stroke-down",
  maintenance: "stroke-free",
  none: "stroke-pill",
  slow: "stroke-slow",
  up: "stroke-olive-soft",
};

const BAR_CLASS: Record<UptimeDayKind, string> = {
  down: "fill-down",
  maintenance: "fill-free",
  none: "fill-pill",
  slow: "fill-slow",
  up: "fill-olive-soft",
};

/** How things are right now, painted as the core of today's ring. */
export type UptimeNow = "down" | "none" | "slow" | "up";

const NOW_CLASS: Record<UptimeNow, string> = {
  down: "fill-down",
  none: "fill-background",
  slow: "fill-slow",
  up: "fill-olive",
};

interface Run {
  end: number;
  kind: UptimeDayKind;
  start: number;
}

/** Neighbouring quiet days become one dotted line, so a year of rows stays light. */
export const toQuietRuns = (days: readonly UptimeDay[]): Run[] => {
  const runs: Run[] = [];
  for (const [index, { kind }] of days.entries()) {
    if (kind === "down" || kind === "slow") {
      continue;
    }
    const last = runs.at(-1);
    if (last?.kind === kind && last.end === index - 1) {
      last.end = index;
    } else {
      runs.push({ end: index, kind, start: index });
    }
  }
  return runs;
};

export const percentAt = (index: number, count: number): string =>
  `${count > 1 ? (index / (count - 1)) * 100 : 100}%`;

function QuietRun({ count, run }: { count: number; run: Run }) {
  const className = DOT_CLASS[run.kind];
  if (run.start === run.end) {
    return (
      <circle
        className={BAR_CLASS[run.kind]}
        cx={percentAt(run.start, count)}
        cy={MIDDLE}
        r={MARK_WIDTH / 2}
      />
    );
  }
  return (
    <line
      className={className}
      pathLength={run.end - run.start + LAST_DOT_ROOM}
      strokeDasharray="0 1"
      strokeLinecap="round"
      strokeWidth={MARK_WIDTH}
      x1={percentAt(run.start, count)}
      x2={percentAt(run.end, count)}
      y1={MIDDLE}
      y2={MIDDLE}
    />
  );
}

interface TodayRingProps {
  kind: UptimeDayKind;
  now: UptimeNow;
  /** Changes with every check; the ring answers with one soft pulse. */
  pulseKey?: number;
}

function TodayRing({ kind, now, pulseKey }: TodayRingProps) {
  return (
    <>
      {pulseKey === undefined ? null : (
        <circle
          className={cn(
            "fill-mode-forwards origin-center animate-ping fill-none [animation-duration:1.2s] [animation-iteration-count:1] [transform-box:fill-box] motion-reduce:hidden",
            DOT_CLASS[kind]
          )}
          cx="100%"
          cy={MIDDLE}
          key={pulseKey}
          r="5"
          strokeWidth="1"
        />
      )}
      <circle
        className={cn(NOW_CLASS[now], DOT_CLASS[kind])}
        cx="100%"
        cy={MIDDLE}
        r="3.75"
        strokeWidth="2.5"
      />
    </>
  );
}

interface UptimeMarksProps {
  days: readonly UptimeDay[];
  now: UptimeNow;
  pulseKey?: number;
}

/** A calm quarter is one quiet line; a bad day stands up; today is the ring. */
export function UptimeMarks({ days, now, pulseKey }: UptimeMarksProps) {
  const count = days.length;
  const today = days.at(-1);
  const past = days.slice(0, -1);
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-y-0 start-0.5 end-1.25 h-6 w-[calc(100%-0.4375rem)] overflow-visible"
    >
      {toQuietRuns(past).map((run) => (
        <QuietRun count={count} key={run.start} run={run} />
      ))}
      {past.map((day, index) => {
        if (day.kind !== "down" && day.kind !== "slow") {
          return null;
        }
        const height = markHeightOf(day);
        return (
          <rect
            className={BAR_CLASS[day.kind]}
            height={height}
            key={day.date}
            rx={MARK_WIDTH / 2}
            transform={`translate(${-MARK_WIDTH / 2} 0)`}
            width={MARK_WIDTH}
            x={percentAt(index, count)}
            y={(STRIP_HEIGHT - height) / 2}
          />
        );
      })}
      {today ? (
        <TodayRing kind={today.kind} now={now} pulseKey={pulseKey} />
      ) : null}
    </svg>
  );
}
