export const DAY_COUNT = 90;
const DAY_MS = 24 * 60 * 60 * 1000;
const LAST_DAY = Date.UTC(2026, 11, 12);

const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

interface Trouble {
  /** Days before the last one. */
  daysAgo: number;
  hours: string;
  kind: "slow" | "down";
  minutes: number;
  note: string;
}

export interface Monitor {
  name: string;
  troubles: readonly Trouble[];
  verb: "was" | "were";
}

export const MONITORS: readonly Monitor[] = [
  { name: "Dashboard", troubles: [], verb: "was" },
  {
    name: "Public API",
    troubles: [
      {
        daysAgo: 8,
        hours: "09:10 to 09:19 UTC",
        kind: "slow",
        minutes: 9,
        note: "It answered, but later than the limit you set.",
      },
    ],
    verb: "was",
  },
  {
    name: "Email delivery",
    troubles: [
      {
        daysAgo: 64,
        hours: "07:30 to 07:35 UTC",
        kind: "slow",
        minutes: 5,
        note: "It answered, but later than the limit you set.",
      },
    ],
    verb: "was",
  },
  {
    name: "File uploads",
    troubles: [
      {
        daysAgo: 24,
        hours: "16:02 to 16:16 UTC",
        kind: "down",
        minutes: 14,
        note: "Reflet opened the incident, and closed it when the checks passed again.",
      },
    ],
    verb: "were",
  },
];

const daysAgoOf = (day: number) => DAY_COUNT - 1 - day;

export const dayLabel = (day: number): string =>
  dayFormat.format(LAST_DAY - daysAgoOf(day) * DAY_MS);

export const troubleOn = (monitor: Monitor, day: number): Trouble | null =>
  monitor.troubles.find(({ daysAgo }) => daysAgo === daysAgoOf(day)) ?? null;

/** The day the example opens on: the latest one with something to explain. */
export const FIRST_DAY =
  DAY_COUNT -
  1 -
  Math.min(
    ...MONITORS.flatMap(({ troubles }) =>
      troubles.map(({ daysAgo }) => daysAgo)
    )
  );

/** One day in words: what went wrong, for how long, and what Reflet did. */
export const explainDay = (day: number): { detail: string; title: string } => {
  for (const monitor of MONITORS) {
    const trouble = troubleOn(monitor, day);
    if (trouble) {
      const { hours, kind, minutes, note } = trouble;
      return {
        detail: `${hours}. ${note}`,
        title: `${monitor.name} ${monitor.verb} ${kind} for ${minutes} minutes`,
      };
    }
  }
  return {
    detail: `All ${MONITORS.length} services answered every check.`,
    title: "Nothing went wrong",
  };
};
