import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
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

  describe("on the way back to the list on a phone", () => {
    const people = ["Ada", "Bob", "Cleo"];

    const page = (openName: string | null, names: string[] = people) => (
      <SplitPage
        list={names.map((name) => (
          <a
            aria-current={name === openName ? "true" : undefined}
            href={`/inbox/${name}`}
            key={name}
          >
            {name}
          </a>
        ))}
        listLabel="Conversations"
        onBack={vi.fn()}
        showDetail={openName !== null}
      >
        <p>Is there a dark mode?</p>
      </SplitPage>
    );

    /** Both panes in turn, with the hidden one played by hand. */
    const openAndLeave = (openName: string, left: string[] = people) => {
      const { rerender } = render(page(null));
      const list = screen.getByRole("region", { name: "Conversations" });
      list.style.display = "none";
      rerender(page(openName));
      const detail = document.activeElement;
      if (!(detail instanceof HTMLElement)) {
        throw new Error("The detail pane has no focus");
      }
      rerender(page(openName, left));
      list.style.display = "";
      detail.style.display = "none";
      act(() => detail.blur());
      rerender(page(null, left));
      return list;
    };

    beforeEach(() => {
      Element.prototype.scrollIntoView = vi.fn();
    });

    it("gives the focus to the row that was open", () => {
      openAndLeave("Bob");
      expect(screen.getByRole("link", { name: "Bob" })).toHaveFocus();
    });

    it("gives it to the list when that row is gone", () => {
      const list = openAndLeave("Bob", ["Ada", "Cleo"]);
      expect(list).toHaveFocus();
    });
  });

  it("leaves focus alone when both panes stay on screen", () => {
    const { rerender } = render(<Inbox showDetail={false} />);

    rerender(<Inbox showDetail />);

    expect(document.activeElement).toBe(document.body);
  });

  it.each(["list", "detail"] as const)(
    "takes the focus of a button that leaves its %s",
    async (pane) => {
      const page = (button: ReactNode) => (
        <SplitPage
          list={pane === "list" ? button : <p>Sofia Klein</p>}
          listLabel="Conversations"
          onBack={vi.fn()}
          showDetail
        >
          <h2>Dark mode</h2>
          {pane === "detail" ? button : null}
        </SplitPage>
      );
      const { rerender } = render(page(<button type="button">Close</button>));
      const button = screen.getByRole("button", { name: "Close" });
      const section = button.closest("section");
      await userEvent.click(button);
      rerender(page(null));
      await waitFor(() => expect(section).toHaveFocus());
    }
  );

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

  it("keeps the focus in the profile when a button of it leaves", async () => {
    const page = (content: ReactNode) => (
      <SplitPage
        aside={{
          content,
          label: "Customer",
          onOpenChange: vi.fn(),
          open: false,
        }}
        list={<p>Sofia Klein</p>}
        listLabel="Conversations"
        onBack={vi.fn()}
        showDetail
      >
        <p>Is there a dark mode?</p>
      </SplitPage>
    );
    const { rerender } = render(page(<button type="button">Try again</button>));
    screen.getByRole("button", { name: "Try again" }).focus();
    rerender(page(<p>Northwind</p>));
    await waitFor(() =>
      expect(
        screen.getByRole("complementary", { name: "Customer" })
      ).toHaveFocus()
    );
  });
});
