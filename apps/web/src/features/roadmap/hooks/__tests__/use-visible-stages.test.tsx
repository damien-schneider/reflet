import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useVisibleStages } from "@/features/roadmap/hooks/use-visible-stages";

const LANE_WIDTH = 300;
const STAGES = ["backlog", "planned", "shipped"];

/** Never says anything: what shows is there without it. */
class SilentObserver {
  readonly disconnect = vi.fn();
  readonly observe = vi.fn();
}

function Lanes() {
  const { viewportRef, visibleIds } = useVisibleStages(STAGES);
  return (
    <>
      <p>{visibleIds.join()}</p>
      <div data-width="650" ref={viewportRef}>
        {STAGES.map((id) => (
          <div data-stage-id={id} key={id} />
        ))}
      </div>
    </>
  );
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", SilentObserver);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function rectOf(this: Element) {
      const index = STAGES.indexOf(this.getAttribute("data-stage-id") ?? "");
      return index < 0
        ? new DOMRect(0, 0, Number(this.getAttribute("data-width")), 500)
        : new DOMRect(index * LANE_WIDTH, 0, LANE_WIDTH, 500);
    }
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("knows which lanes fit before the board is painted", () => {
  render(<Lanes />);
  expect(screen.getByText("backlog,planned")).toBeInTheDocument();
});
