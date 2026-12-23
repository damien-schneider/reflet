import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MilestoneEntry } from "@/features/portal/roadmap/milestones/milestone-entry";
import { makeMilestone } from "@/features/roadmap/lib/testing/board-fixtures";
import { aPortal } from "@/testing/portal-fixture";
import { READER_ZONES } from "@/testing/time-zones";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const HOUR = 3_600_000;
const JANUARY_8 = Date.UTC(2027, 0, 8);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const PICKED = {
  "at midnight in Paris, before days were kept in UTC": JANUARY_8 - HOUR,
  "at midnight in New York, before days were kept in UTC": JANUARY_8 + 5 * HOUR,
  "at midnight in UTC": JANUARY_8,
};

it.each(
  READER_ZONES.flatMap((zone) =>
    Object.entries(PICKED).map(([how, targetDate]) => ({
      how,
      targetDate,
      zone,
    }))
  )
)(
  "promises Jan 8 to a customer in $zone, kept $how",
  ({ targetDate, zone }) => {
    vi.stubEnv("TZ", zone);
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 23), toFake: ["Date"] });
    render(
      <MilestoneEntry
        links={aPortal().links}
        milestone={makeMilestone("4.2", { targetDate })}
      />
    );
    expect(screen.getByText("Planned for Jan 8")).toBeVisible();
  }
);
