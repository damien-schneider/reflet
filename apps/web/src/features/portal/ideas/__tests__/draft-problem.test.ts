import { expect, it } from "vitest";
import { draftProblem } from "@/features/portal/ideas/composer/draft/use-post-idea";
import { EMPTY_IDEA } from "@/store/portal-drafts";

const idea = { ...EMPTY_IDEA, title: "Dark theme" };

it("needs a title and nothing else", () => {
  expect(draftProblem({ ...EMPTY_IDEA, title: "  " })).toEqual({
    field: "title",
    text: "Write your idea first",
  });
  expect(draftProblem(idea)).toBeNull();
});

it("checks an email only when there is one", () => {
  expect(draftProblem({ ...idea, email: "ada@" })).toEqual({
    field: "email",
    text: "Check the email address, or leave it empty",
  });
  expect(draftProblem({ ...idea, email: " ada@example.com " })).toBeNull();
});
