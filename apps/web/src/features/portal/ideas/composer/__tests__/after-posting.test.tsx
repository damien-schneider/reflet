import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  HeldIdeas,
  PostedNote,
} from "@/features/portal/ideas/composer/after-posting";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { toId } from "@/lib/convex-helpers";
import { answerPart, refuse, resetConvex } from "@/testing/fake-convex";
import { aPortal } from "@/testing/portal-fixture";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const portal = aPortal();
const maya: PortalViewer = {
  isAdmin: false,
  isEmailVerified: true,
  isTeam: false,
  kind: "person",
  person: { name: "Maya Chen" },
};

beforeEach(resetConvex);

it("says the idea is on the board once it is, and not before", () => {
  render(<PostedNote portal={portal} postedId={toId("feedback", "idea_1")} />);
  expect(
    screen.getByText(/It goes on the board after a quick check\.$/)
  ).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();

  answerPart(api.feedback.queries.get, { isApproved: true });
  expect(screen.getByText("Your idea is on the board.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open it" })).toHaveAttribute(
    "href",
    "/acme/feedback/idea_1"
  );
});

it("still says so when the server can’t be asked for a while", () => {
  answerPart(api.feedback.queries.get, { isApproved: true });
  render(<PostedNote portal={portal} postedId={toId("feedback", "idea_1")} />);
  refuse(api.feedback.queries.get);
  expect(screen.getByText("Your idea is on the board.")).toBeInTheDocument();
});

it("says the team reads it first where the team approves requests", () => {
  const strict = aPortal({ feedbackSettings: { requireApproval: true } });
  render(<PostedNote portal={strict} postedId={toId("feedback", "idea_1")} />);
  expect(screen.getByText(/once they approve it\.$/)).toBeInTheDocument();
});

it("shows people with an account what still waits", () => {
  answerPart(api.feedback.portal.listMyHeldIdeas, [
    { _id: "idea_1", createdAt: Date.now(), excerpt: "", title: "Dark theme" },
  ]);
  const { rerender } = render(<HeldIdeas portal={portal} viewer={maya} />);
  expect(
    screen.getByRole("region", { name: /^Not on the board yet\./ })
  ).toHaveTextContent("Dark theme");

  rerender(<HeldIdeas portal={portal} viewer={{ kind: "visitor" }} />);
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
});
