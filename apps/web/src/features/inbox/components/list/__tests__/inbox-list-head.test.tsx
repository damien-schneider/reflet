import { TooltipProvider } from "@ctrl-ui/react/ui/tooltip";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { InboxListHead } from "@/features/inbox/components/list/inbox-list-head";

const showHead = ({
  canSearch = true,
  count,
  isClosedView = false,
}: Partial<ComponentProps<typeof InboxListHead>> = {}) => {
  const onWriteEmail = vi.fn();
  const onLeaveClosed = vi.fn();
  render(
    <TooltipProvider>
      <InboxListHead
        canSearch={canSearch}
        count={count}
        isClosedView={isClosedView}
        onLeaveClosed={onLeaveClosed}
        onSearch={vi.fn()}
        onWriteEmail={onWriteEmail}
        ownerMenu={null}
        search=""
      />
    </TooltipProvider>
  );
  return { onLeaveClosed, onWriteEmail };
};

describe("InboxListHead", () => {
  it("starts an email with C, and only outside a field", async () => {
    const { onWriteEmail } = showHead();
    await userEvent.keyboard("c");
    expect(onWriteEmail).toHaveBeenCalledOnce();

    await userEvent.keyboard("/");
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Search conversations" }),
      "coffee"
    );
    expect(onWriteEmail).toHaveBeenCalledOnce();
  });

  it("opens the search with / and starts typing at once", async () => {
    showHead();
    expect(screen.queryByRole("searchbox")).toBeNull();
    await userEvent.keyboard("/");
    expect(
      screen.getByRole("searchbox", { name: "Search conversations" })
    ).toHaveFocus();
  });

  it("offers no search while nobody wrote yet", async () => {
    showHead({ canSearch: false });
    await userEvent.keyboard("/");
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Write an email" })
    ).toBeInTheDocument();
  });

  it("names the closed list and the way back", async () => {
    const { onLeaveClosed } = showHead({ count: 12, isClosedView: true });
    expect(screen.getByRole("heading", { name: "Closed" })).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Back to open conversations" })
    );
    expect(onLeaveClosed).toHaveBeenCalledOnce();
  });
});
