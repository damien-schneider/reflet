import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlanNotice } from "@/features/feedback/requests/state/plan-notice";
import {
  answerQuery,
  resetServer,
} from "@/features/feedback/testing/fakes/server";
import { workspace } from "@/features/feedback/testing/requests";

vi.mock(
  "convex/react",
  async () =>
    (await import("@/features/feedback/testing/fakes/server")).convexReact
);

afterEach(resetServer);

const showNotice = (feedback: number, isOwner = true) => {
  answerQuery("billing/queries:getStatus", () => ({
    isOwner,
    limits: { maxFeedback: 100 },
    usage: { feedback },
  }));
  return render(<PlanNotice workspace={workspace()} />);
};

describe("PlanNotice", () => {
  it("stays away while there is room", () => {
    expect(showNotice(79).container).toBeEmptyDOMElement();
  });

  it("speaks up before the plan is full and leads an owner to the plans", () => {
    showNotice(80);
    expect(
      screen.getByText("80 of the 100 requests in your plan are used.")
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute(
      "href",
      "/dashboard/acme/project/billing"
    );
  });

  it("tells a member who can help once it is full", () => {
    showNotice(100, false);
    expect(
      screen.getByText(
        "Your plan holds 100 requests and you have 100. New ones can’t be added. An owner can change the plan."
      )
    ).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
