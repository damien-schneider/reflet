import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { SimilarIdeas } from "@/features/portal/ideas/composer/similar-ideas";
import { answerPart, resetConvex } from "@/testing/fake-convex";
import { aPortal } from "@/testing/portal-fixture";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/features/portal/ideas/vote/idea-vote", () => ({
  IdeaVote: ({ idea }: { idea: { title: string } }) => (
    <button type="button">Vote for {idea.title}</button>
  ),
}));

const portal = aPortal();
const MATCHES = [
  { _id: "f1", semanticStatus: "planned", title: "Dark mode, please" },
] as const;

/** Any other title is still being looked up. */
const lookUp = vi.fn(({ title }: { title: string }) =>
  title === "dark mode" ? MATCHES : undefined
);

const list = (title: string) => <SimilarIdeas portal={portal} title={title} />;

beforeEach(() => {
  lookUp.mockClear();
  resetConvex();
  answerPart(api.feedback.portal.similarIdeas, lookUp);
});

it("offers what is already there, to vote for or to read", () => {
  render(list("dark mode"));

  expect(screen.getByRole("status")).toHaveTextContent(
    "1 similar idea on the board"
  );
  expect(
    screen.getByRole("button", { name: "Vote for Dark mode, please" })
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Dark mode, please" })
  ).toHaveAttribute("href", "/acme/feedback/f1");
});

it("keeps the last matches while the next letters are looked up", async () => {
  const { rerender } = render(list("dark mode"));
  rerender(list("dark mode at night"));

  await waitFor(() =>
    expect(lookUp).toHaveBeenCalledWith({
      organizationId: portal.org._id,
      title: "dark mode at night",
    })
  );
  expect(screen.getByRole("link")).toBeInTheDocument();
});

it("asks nothing for a letter or two, and shows nothing for an empty field", () => {
  const { rerender } = render(list("da"));
  expect(lookUp).not.toHaveBeenCalled();

  rerender(list(""));
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});
