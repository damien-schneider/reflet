import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

import { SubscriptionPage } from "@/features/subscriptions/components/subscription-page";
import {
  allSent,
  answer,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

const { confirmByToken, resubscribeByToken, unsubscribeByToken } =
  api.changelog.subscriptions;
const status = api.status.subscriptions;

const releases = {
  alreadyDone: false,
  changelogUrl: "https://acme.test/changelog",
  list: "changelog",
  organizationName: "Acme",
  organizationSlug: "acme",
} as const;

beforeEach(() => {
  resetConvex();
  visit("/subscriptions?list=changelog&token=t1");
});

describe("SubscriptionPage", () => {
  it("confirms once and names the company", async () => {
    answer(confirmByToken, releases);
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
    expect(allSent()).toEqual([
      ["changelog/subscriptions:confirmByToken", { token: "t1" }],
    ]);
  });

  it("unsubscribes someone who asked for something, and takes it back", async () => {
    answer(unsubscribeByToken, { ...releases, list: "requests" });
    answer(resubscribeByToken, { ...releases, list: "requests" });
    const user = userEvent.setup();
    render(<SubscriptionPage action="unsubscribe" />);
    expect(
      await screen.findByText(
        "You will get no more emails from Acme about requests and releases."
      )
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: /undo/ }));
    expect(sentTo(resubscribeByToken)).toEqual([{ token: "t1" }]);
    expect(
      await screen.findByRole("heading", { name: "You’re subscribed" })
    ).toBeVisible();
  });

  it("says so when the way back is closed", async () => {
    answer(unsubscribeByToken, releases);
    refuse(resubscribeByToken, new Error("[Request ID: 1] Server Error"));
    const user = userEvent.setup();
    render(<SubscriptionPage action="unsubscribe" />);
    await user.click(await screen.findByRole("button", { name: /undo/ }));
    expect(
      await screen.findByText(/Couldn’t subscribe you again/)
    ).toBeVisible();
  });

  it("treats a second unsubscribe from status emails as done", async () => {
    visit("/subscriptions?list=status&token=t2");
    answer(status.unsubscribe, { organizationName: null, success: false });
    render(<SubscriptionPage action="unsubscribe" />);
    expect(
      await screen.findByRole("heading", {
        name: "You’re already off this list",
      })
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /undo/ })).toBeNull();
  });

  it("explains a used status link without server noise", async () => {
    visit("/subscriptions?list=status&token=t2");
    refuse(status.confirm, new Error("[Request ID: 1] Server Error"));
    render(<SubscriptionPage action="confirm" />);
    expect(
      await screen.findByText(/If you confirmed before, you are on the list/)
    ).toBeVisible();
    expect(screen.queryByText(/Request ID/)).toBeNull();
  });

  it("does not call the server for an incomplete link", () => {
    visit("/subscriptions?list=changelog");
    render(<SubscriptionPage action="unsubscribe" />);
    expect(
      screen.getByRole("heading", { name: "This link doesn’t work" })
    ).toBeVisible();
    expect(allSent()).toEqual([]);
  });
});
