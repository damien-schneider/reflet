import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReleaseUpdates } from "@/features/portal/updates/release-updates";
import {
  answer,
  answerPart,
  resetConvex,
  sentTo,
  setAuth,
} from "@/testing/fake-convex";
import { aPortal } from "@/testing/portal-fixture";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { subscriptions } = api.changelog;
const portal = aPortal();
const organizationId = portal.org._id;

const planSendsEmail = (canEmailSubscribers: boolean) =>
  answerPart(api.billing.queries.getPublicPlanFeatures, {
    canEmailSubscribers,
  });

const open = async () => {
  render(<ReleaseUpdates label="Subscribe" portal={portal} />);
  await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
};

beforeEach(() => {
  resetConvex();
  setAuth({ isAuthenticated: false, isLoading: false });
  planSendsEmail(true);
  answer(subscriptions.isSubscribed, false);
});

describe("following the releases", () => {
  it("takes an address from a visitor", async () => {
    await open();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Your email" }),
      "ada@example.com{Enter}"
    );
    expect(sentTo(subscriptions.subscribeByEmail)).toEqual([
      { email: "ada@example.com", organizationId },
    ]);
  });

  it("promises no email on a plan that sends none", async () => {
    planSendsEmail(false);
    await open();
    expect(
      screen.getByRole("heading", { name: "Follow new releases" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Your email" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Copy the feed’s address" })
    ).toBeInTheDocument();
  });

  it("offers nothing where neither an email nor a feed would arrive", () => {
    planSendsEmail(false);
    render(
      <ReleaseUpdates label="Subscribe" portal={aPortal({ isPublic: false })} />
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("lets somebody with an account leave again", async () => {
    setAuth({ isAuthenticated: true, isLoading: false });
    answerPart(api.auth.queries.getCurrentUser, { email: "maya@acme.example" });
    answer(api.organizations.members.getMembership, null);
    answer(subscriptions.isSubscribed, true);
    render(<ReleaseUpdates label="Subscribe" portal={portal} />);
    await userEvent.click(screen.getByRole("button", { name: "Subscribed" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Stop these emails" })
    );
    expect(sentTo(subscriptions.unsubscribe)).toEqual([{ organizationId }]);
  });
});
