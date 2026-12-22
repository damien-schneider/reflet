import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import {
  HeldIdeas,
  PostedNote,
} from "@/features/portal/ideas/composer/after-posting";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";

const server = vi.hoisted(() => ({ answers: {} as Record<string, unknown> }));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: {
      portal: { listMyHeldIdeas: "held" },
      queries: { get: "idea" },
    },
  },
}));
vi.mock("convex/react", () => ({
  useQuery: (name: string, args: unknown) =>
    args === "skip" ? undefined : server.answers[name],
}));

const portal = {
  links: { idea: (id: string) => `/acme/feedback/${id}` },
  org: { _id: "org_1", name: "Acme" },
} as unknown as Portal;

const note = () => (
  <PostedNote portal={portal} postedId={"idea_1" as Id<"feedback">} />
);

beforeEach(() => {
  server.answers = {};
});

it("says the idea is on the board once it is, and not before", () => {
  const { rerender } = render(note());
  expect(
    screen.getByText(/It goes on the board after a first check\.$/)
  ).toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();

  server.answers.idea = { isApproved: true };
  rerender(note());
  expect(screen.getByText("Your idea is on the board.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open it" })).toHaveAttribute(
    "href",
    "/acme/feedback/idea_1"
  );
});

it("shows people with an account what still waits", () => {
  server.answers.held = [
    { _id: "idea_1", createdAt: Date.now(), excerpt: "", title: "Dark theme" },
  ];
  const viewer = { kind: "person" } as unknown as PortalViewer;
  const { rerender } = render(<HeldIdeas portal={portal} viewer={viewer} />);
  expect(
    screen.getByRole("region", { name: /^Not on the board yet\./ })
  ).toHaveTextContent("Dark theme");

  rerender(<HeldIdeas portal={portal} viewer={{ kind: "visitor" }} />);
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
});
