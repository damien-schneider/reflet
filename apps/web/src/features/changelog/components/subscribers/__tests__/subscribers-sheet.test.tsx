import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SubscribersSheet } from "@/features/changelog/components/subscribers/subscribers-sheet";
import { toId } from "@/lib/convex-helpers";
import { resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const open = async (
  isPublic: boolean,
  subscriberCount: number,
  emailsEnabled = true
) => {
  render(
    <SubscribersSheet
      isPublic={isPublic}
      organizationId={toId("organizations", "org")}
      orgSlug="acme"
      subscribers={{ emailsEnabled, isPartial: false, subscriberCount }}
    />
  );
  await userEvent.click(screen.getByRole("button", { name: "Subscribers" }));
};

beforeEach(resetConvex);

describe("the subscribers of a changelog", () => {
  it("says that a private workspace emails its team alone", async () => {
    await open(false, 0);
    expect(
      await screen.findByText(
        "Only people on your team get an email when a release goes out."
      )
    ).toBeVisible();
  });

  it("does not call the members of a private one on Free its subscribers", async () => {
    await open(false, 0, false);
    expect(
      await screen.findByText(
        "Release emails need Pro. In a private workspace they only go to your team."
      )
    ).toBeVisible();
  });

  it("counts who subscribed to a public one on Free", async () => {
    await open(true, 4, false);
    expect(
      await screen.findByText(
        "4 people subscribed. They get nothing yet: release emails need Pro."
      )
    ).toBeVisible();
  });

  it("counts who gets the emails of a public one", async () => {
    await open(true, 4);
    expect(
      await screen.findByText("4 people get an email when a release goes out.")
    ).toBeVisible();
  });
});
