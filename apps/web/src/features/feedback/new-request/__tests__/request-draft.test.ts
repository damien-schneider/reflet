import { describe, expect, it } from "vitest";
import type { NewRequestDraft } from "@/features/feedback/new-request/request-draft";
import {
  askerName,
  createArgs,
  draftProblem,
  NEW_REQUEST,
} from "@/features/feedback/new-request/request-draft";
import { STAGES, tag, workspace } from "@/features/feedback/testing/requests";

const draft = (change: Partial<NewRequestDraft>): NewRequestDraft => ({
  ...NEW_REQUEST,
  title: "Dark mode",
  ...change,
});

describe("what is missing before a request can be added", () => {
  it("is a title that says something", () => {
    expect(draftProblem(draft({ title: "   " }))).toBe(
      "Say in a few words what people need."
    );
  });

  it("is room in the title", () => {
    expect(draftProblem(draft({ title: "a".repeat(103) }))).toBe(
      "The title is 3 characters too long."
    );
    expect(draftProblem(draft({ title: ` ${"a".repeat(100)} ` }))).toBeNull();
  });
});

describe("what is sent", () => {
  const { id } = workspace();

  it("is only the words when nothing else was chosen", () => {
    expect(createArgs(id, draft({ title: " Dark mode " }))).toEqual({
      description: "",
      organizationId: id,
      title: "Dark mode",
    });
  });

  it("is everything that was chosen", () => {
    const [, , planned] = STAGES;
    const reports = tag("t1", "Reports");
    expect(
      createArgs(
        id,
        draft({
          asker: {
            person: { email: "ada@halcyon.example", name: "Ada Okafor" },
            target: { email: "ada@halcyon.example" },
          },
          attachments: ["https://files.example/one.png"],
          description: " At night ",
          isTeamOnly: true,
          owner: { id: "user-me", name: "Maya Chen" },
          stage: planned ?? null,
          tags: [reports],
        })
      )
    ).toEqual({
      assigneeId: "user-me",
      attachments: ["https://files.example/one.png"],
      description: "At night",
      isInternal: true,
      onBehalfOf: { email: "ada@halcyon.example" },
      organizationId: id,
      organizationStatusId: planned?._id,
      tagIds: [reports._id],
      title: "Dark mode",
    });
  });
});

describe("the name of whoever asked", () => {
  it("is the first name, or the email when that is all we have", () => {
    const target = { email: "ada@halcyon.example" };
    expect(askerName({ person: { name: "Ada Okafor" }, target })).toBe("Ada");
    expect(
      askerName({ person: { email: "ada@halcyon.example" }, target })
    ).toBe("ada@halcyon.example");
  });
});
