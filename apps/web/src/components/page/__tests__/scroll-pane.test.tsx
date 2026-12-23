import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScrollPane } from "@/components/page/pane/scroll-pane";

describe("ScrollPane on a card", () => {
  const edges = (container: HTMLElement) =>
    container.querySelectorAll('[data-edge="bottom"]');

  it("paints the page color above the foot of a page", () => {
    const { container } = render(
      <ScrollPane footer="composer">content</ScrollPane>
    );
    expect(edges(container)).toHaveLength(1);
  });

  it("paints nothing on a card, the content fades by itself", () => {
    const { container } = render(
      <ScrollPane footer="composer" isOnCard>
        content
      </ScrollPane>
    );
    expect(edges(container)).toHaveLength(0);
    expect(container.querySelector("[data-mask]")).not.toBeNull();
  });
});
