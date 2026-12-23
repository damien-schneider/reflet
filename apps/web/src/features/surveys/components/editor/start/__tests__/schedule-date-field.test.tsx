import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScheduleDateField } from "@/features/surveys/components/editor/start/schedule-date-field";
import { READER_ZONES } from "@/testing/time-zones";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe.each(READER_ZONES)("the days a survey runs, set in %s", (zone) => {
  it.each([
    { at: [0, 0, 0, 0], edge: "start" },
    { at: [23, 59, 59, 999], edge: "end" },
  ] as const)(
    "keeps its $edge as a moment on that clock",
    async ({ at: [hours, minutes, seconds, ms], edge }) => {
      vi.stubEnv("TZ", zone);
      vi.useFakeTimers({ now: new Date(2027, 0, 4, 21), toFake: ["Date"] });
      const moment = (day: number) =>
        new Date(2027, 0, day, hours, minutes, seconds, ms).getTime();
      const onChange = vi.fn();
      render(
        <ScheduleDateField
          edge={edge}
          emptyLabel="Right away"
          label="Day"
          onChange={onChange}
          value={moment(8)}
        />
      );
      const user = userEvent.setup();
      const field = screen.getByRole("combobox", { name: "Day" });
      expect(field).toHaveTextContent("Jan 8");

      await user.click(field);
      await user.click(
        screen.getByRole("button", { name: /January 9th, 2027/ })
      );
      expect(onChange).toHaveBeenLastCalledWith(moment(9));

      await user.click(field);
      await user.click(screen.getByRole("button", { name: "Right away" }));
      expect(onChange).toHaveBeenLastCalledWith(null);
    }
  );
});
