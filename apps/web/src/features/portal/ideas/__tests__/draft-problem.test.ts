import { expect, it } from "vitest";
import { draftProblem } from "@/features/portal/ideas/composer/use-post-idea";
import { EMPTY_IDEA } from "@/store/portal";

const idea = { ...EMPTY_IDEA, title: "Dark theme" };

it("needs a title and nothing else", () => {
  expect(draftProblem({ ...EMPTY_IDEA, title: "  " })).toBe(
    "Give your idea a title first."
  );
  expect(draftProblem(idea)).toBeNull();
});

it("checks an email only when there is one", () => {
  expect(draftProblem({ ...idea, email: "ada@" })).toBe(
    "Check the email address, or leave it empty."
  );
  expect(draftProblem({ ...idea, email: " ada@example.com " })).toBeNull();
});
