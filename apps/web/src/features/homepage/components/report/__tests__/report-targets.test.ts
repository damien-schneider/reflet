import { describe, expect, it } from "vitest";
import { REPORT_TARGETS } from "@/features/homepage/components/report/report-targets";

const PLACE = /left-\[([\d.]+)%\]/;

/** `captured-report.tsx`: 46rem wide below 768px, held at its right side. */
const SCREENSHOT_PX = 736;

/** `marketing-container.tsx`: 20px beside the page of a phone, then 32px. */
const roomAt = (screen: number) => screen - 2 * (screen < 640 ? 20 : 32);

/** What Tab meets on a screen this wide. */
const reachableAt = (screen: number) =>
  REPORT_TARGETS.filter(
    ({ area }) =>
      !(
        (screen < 640 && area.includes("max-sm:hidden")) ||
        (screen < 768 && area.includes("max-md:hidden"))
      )
  );

describe("the places to point at", () => {
  it.each([320, 390, 639, 640, 767])(
    "are all in view when the screen is %i px wide",
    (screen) => {
      const cutOff = SCREENSHOT_PX - roomAt(screen);
      for (const { area } of reachableAt(screen)) {
        const left = Number(PLACE.exec(area)?.[1]) / 100;
        expect(left * SCREENSHOT_PX, area).toBeGreaterThanOrEqual(cutOff);
      }
    }
  );

  it("are three on a phone and five on a wide screen", () => {
    expect(reachableAt(390)).toHaveLength(3);
    expect(reachableAt(1280)).toHaveLength(5);
  });
});
