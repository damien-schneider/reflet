import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useVisibleStages } from "@/features/roadmap/hooks/use-visible-stages";

const LANE_WIDTH = 300;
const STAGES = ["backlog", "planned", "shipped"];

type Seen = Pick<IntersectionObserverEntry, "intersectionRatio" | "target">;

interface Watch {
  lanes: Element[];
  report: (entries: Seen[]) => void;
}

let watches: Watch[] = [];

/** Says nothing by itself: what shows is there without it. */
class HandObserver {
  readonly watch: Watch;

  constructor(report: Watch["report"]) {
    this.watch = { lanes: [], report };
    watches.push(this.watch);
  }

  disconnect() {
    watches = watches.filter((watch) => watch !== this.watch);
  }

  observe(lane: Element) {
    this.watch.lanes.push(lane);
  }
}

const shareOf = (lane: Element, shown: readonly string[]): number =>
  shown.includes(lane.getAttribute("data-stage-id") ?? "") ? 1 : 0;

/** The board was scrolled until only these lanes show. */
const scrollTo = (...shown: string[]) =>
  act(() => {
    for (const { lanes, report } of watches) {
      const onPage = lanes.filter((lane) => lane.isConnected);
      report(
        onPage.map((target) => ({
          intersectionRatio: shareOf(target, shown),
          target,
        }))
      );
    }
  });

function Lanes({ hasMatch = true }: { hasMatch?: boolean }) {
  const { scrollToStage, viewportRef, visibleIds } = useVisibleStages(
    STAGES,
    hasMatch
  );
  return (
    <>
      <button onClick={() => scrollToStage("shipped")} type="button">
        Shipped
      </button>
      <p>{visibleIds.join()}</p>
      {hasMatch ? (
        <div data-testid="board" data-width="650" ref={viewportRef}>
          {STAGES.map((id) => (
            <div data-stage-id={id} key={id} />
          ))}
        </div>
      ) : null}
    </>
  );
}

beforeEach(() => {
  watches = [];
  vi.stubGlobal("IntersectionObserver", HandObserver);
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

it("follows the board that is on the page, after a search without a match", () => {
  const { rerender } = render(<Lanes />);
  scrollTo("planned", "shipped");
  expect(screen.getByText("planned,shipped")).toBeInTheDocument();

  rerender(<Lanes hasMatch={false} />);
  expect(watches).toHaveLength(0);

  rerender(<Lanes />);
  expect(screen.getByText("backlog,planned")).toBeInTheDocument();
  scrollTo("shipped");
  expect(screen.getByText("shipped")).toBeInTheDocument();
});

it("measures a board that comes later than its stages", () => {
  const { rerender } = render(<Lanes hasMatch={false} />);
  rerender(<Lanes />);
  expect(screen.getByText("backlog,planned")).toBeInTheDocument();
});

it.each([
  ["auto", 2 * LANE_WIDTH],
  ["16px", 2 * LANE_WIDTH - 16],
])("scrolls to a lane with a scroll padding of %s", (padding, left) => {
  const scroll = vi.fn();
  render(<Lanes />);
  const board = screen.getByTestId("board");
  board.style.setProperty("scroll-padding-left", padding);
  Object.assign(board, { scrollTo: scroll });
  fireEvent.click(screen.getByRole("button", { name: "Shipped" }));
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ left }));
});
