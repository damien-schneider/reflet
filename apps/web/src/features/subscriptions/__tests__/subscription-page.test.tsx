import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { getFunctionName } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  params: new URLSearchParams(),
  run: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useSearchParams: () => mocks.params }));
vi.mock("convex/react", () => ({
  useMutation:
    (reference: Parameters<typeof getFunctionName>[0]) => (args: unknown) =>
      mocks.run(getFunctionName(reference), args),
}));

import { SubscriptionPage } from "@/features/subscriptions/components/subscription-page";

const releases = {
  alreadyDone: false,
  changelogUrl: "https://acme.test/changelog",
  list: "changelog",
  organizationName: "Acme",
  organizationSlug: "acme",
};

beforeEach(() => {
  mocks.run.mockReset();
  mocks.params = new URLSearchParams("list=changelog&token=t1");
});

describe("SubscriptionPage", () => {
  it("confirms once and names the company", async () => {
    mocks.run.mockResolvedValue(releases);
    render(<SubscriptionPage action="confirm" />);
    expect(
      await screen.findByRole("heading", { name: "You’re subscribed" })
    ).toBeVisible();
    expect(
      screen.getByText("You get an email when Acme publishes a release.")
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Read the changelog" })
    ).toHaveAttribute("href", "https://acme.test/changelog");
    expect(mocks.run).toHaveBeenCalledExactlyOnceWith(
      "changelog/subscriptions:confirmByToken",
      { token: "t1" }
    );
  });

  it("unsubscribes someone who asked for something, and takes it back", async () => {
    mocks.run.mockResolvedValue({ ...releases, list: "requests" });
    const user = userEvent.setup();
    render(<SubscriptionPage action="unsubscribe" />);
    expect(
      await screen.findByText(
        "You will get no more emails from Acme about requests and releases."
      )
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /undo/ }));
    expect(mocks.run).toHaveBeenLastCalledWith(
      "changelog/subscriptions:resubscribeByToken",
      { token: "t1" }
    );
    expect(
      await screen.findByRole("heading", { name: "You’re subscribed" })
    ).toBeVisible();
  });

  it("says so when the way back is closed", async () => {
    mocks.run.mockResolvedValueOnce(releases);
    mocks.run.mockRejectedValueOnce(new Error("[Request ID: 1] Server Error"));
    const user = userEvent.setup();
    render(<SubscriptionPage action="unsubscribe" />);
    await user.click(await screen.findByRole("button", { name: /undo/ }));
    expect(
      await screen.findByText(/Couldn’t subscribe you again/)
    ).toBeVisible();
  });

  it("treats a second unsubscribe from status emails as done", async () => {
    mocks.params = new URLSearchParams("list=status&token=t2");
    mocks.run.mockResolvedValue({ organizationName: null, success: false });
    render(<SubscriptionPage action="unsubscribe" />);
    expect(
      await screen.findByRole("heading", {
        name: "You’re already off this list",
      })
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /undo/ })).toBeNull();
  });

  it("explains a used status link without server noise", async () => {
    mocks.params = new URLSearchParams("list=status&token=t2");
    mocks.run.mockRejectedValue(new Error("[Request ID: 1] Server Error"));
    render(<SubscriptionPage action="confirm" />);
    expect(
      await screen.findByText(/If you confirmed before, you are on the list/)
    ).toBeVisible();
    expect(screen.queryByText(/Request ID/)).toBeNull();
  });

  it("does not call the server for an incomplete link", () => {
    mocks.params = new URLSearchParams("list=changelog");
    render(<SubscriptionPage action="unsubscribe" />);
    expect(
      screen.getByRole("heading", { name: "This link doesn’t work" })
    ).toBeVisible();
    expect(mocks.run).not.toHaveBeenCalled();
  });
});
