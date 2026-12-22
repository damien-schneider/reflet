import { Button } from "@ctrl-ui/react/ui/button";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RequestPicker } from "@/components/request/request-picker";

class NoResizes implements ResizeObserver {
  disconnect() {}
  observe() {}
  unobserve() {}
}

vi.stubGlobal("ResizeObserver", NoResizes);
Element.prototype.scrollIntoView = vi.fn();

const DARK_MODE = { _id: "r1", title: "Dark mode", voteCount: 48 };
const OKTA = { _id: "r2", title: "Sign in with Okta", voteCount: 17 };

const picker = (requests: (typeof OKTA)[] | undefined, onPick: () => void) => (
  <RequestPicker
    onPick={onPick}
    onSearchChange={vi.fn()}
    requests={requests}
    search=""
  >
    <Button>Link a request</Button>
  </RequestPicker>
);

describe("RequestPicker", () => {
  it("picks the first result with Enter when results arrive after the last key", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    const { rerender } = render(picker([DARK_MODE], onPick));
    await user.click(screen.getByRole("button", { name: "Link a request" }));
    await user.click(screen.getByPlaceholderText("Find a request"));

    rerender(picker(undefined, onPick));
    expect(screen.getByText("Looking…")).toBeInTheDocument();
    rerender(picker([OKTA], onPick));
    await user.keyboard("{Enter}");

    expect(onPick).toHaveBeenCalledWith(OKTA);
  });

  it("says so when nothing matches", async () => {
    const user = userEvent.setup();
    render(picker([], vi.fn()));
    await user.click(screen.getByRole("button", { name: "Link a request" }));

    expect(
      screen.getByText("No request matches, or it is linked already.")
    ).toBeInTheDocument();
  });
});
