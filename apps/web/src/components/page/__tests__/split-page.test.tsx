import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setViewportWidth } from "@/components/page/__tests__/viewport.fixtures";
import { SplitPage } from "@/components/page/split-page";

interface InboxProps {
  isAsideOpen?: boolean;
  onAsideOpenChange?: (open: boolean) => void;
  onBack?: () => void;
  showDetail: boolean;
}

function Inbox({
  isAsideOpen = false,
  onAsideOpenChange = vi.fn(),
  onBack = vi.fn(),
  showDetail,
}: InboxProps) {
  return (
    <SplitPage
      aside={{
        content: <p>Sofia Klein, Northwind</p>,
        label: "Customer",
        onOpenChange: onAsideOpenChange,
        open: isAsideOpen,
      }}
      list={<p>Sofia Klein</p>}
      listLabel="Conversations"
      onBack={onBack}
      showDetail={showDetail}
    >
      <p>Is there a dark mode?</p>
    </SplitPage>
  );
}

describe("SplitPage", () => {
  beforeEach(() => {
    setViewportWidth(1440);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the list and offers the way back to it", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<Inbox onBack={onBack} showDetail />);

    expect(
      screen.getByRole("region", { name: "Conversations" })
    ).toHaveTextContent("Sofia Klein");

    await user.click(screen.getByRole("button", { name: "Conversations" }));

    expect(onBack).toHaveBeenCalledOnce();
  });

  it("moves focus to the pane that replaced the one it was in", () => {
    const { rerender } = render(<Inbox showDetail={false} />);
    const list = screen.getByRole("region", { name: "Conversations" });
    // jsdom has no Tailwind, so the class that hides a pane on a phone is
    // played by hand.
    list.style.display = "none";

    rerender(<Inbox showDetail />);

    expect(document.activeElement).toHaveTextContent("Is there a dark mode?");
    expect(document.activeElement).not.toBe(list);
  });

  it("leaves focus alone when both panes stay on screen", () => {
    const { rerender } = render(<Inbox showDetail={false} />);

    rerender(<Inbox showDetail />);

    expect(document.activeElement).toBe(document.body);
  });

  it("shows the customer beside the conversation, or in a sheet", async () => {
    const user = userEvent.setup();
    const onAsideOpenChange = vi.fn();
    const { unmount } = render(<Inbox showDetail />);

    expect(
      screen.getByRole("complementary", { name: "Customer" })
    ).toHaveTextContent("Northwind");
    unmount();

    setViewportWidth(1100);
    render(
      <Inbox isAsideOpen onAsideOpenChange={onAsideOpenChange} showDetail />
    );

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(
      await screen.findByRole("dialog", { name: "Customer" })
    ).toHaveTextContent("Northwind");

    await user.keyboard("{Escape}");

    expect(onAsideOpenChange.mock.calls[0]?.[0]).toBe(false);
  });
});
