import { describe, expect, it } from "vitest";
import type { NewRequestDraft } from "@/features/feedback/new-request/request-draft";
import {
  askerName,
  createArgs,
  NEW_REQUEST,
  newRequestDraft,
} from "@/features/feedback/new-request/request-draft";
import { STAGES, tag, workspace } from "@/features/feedback/testing/requests";

const draft = (change: Partial<NewRequestDraft>): NewRequestDraft => ({
  ...NEW_REQUEST,
  title: "Dark mode",
  ...change,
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
          description: " At night ",
          isTeamOnly: true,
          owner: { id: "user-me", name: "Maya Chen" },
          stage: planned ?? null,
          tags: [reports],
        })
      )
    ).toEqual({
      assigneeId: "user-me",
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

describe("a draft the browser kept", () => {
  it("fits when it was written here", () => {
    const [, , planned] = STAGES;
    const kept = draft({
      asker: {
        person: { email: "ada@halcyon.example", name: "Ada Okafor" },
        target: { email: "ada@halcyon.example" },
      },
      stage: planned ?? null,
      tags: [tag("t1", "Reports")],
    });
    const stored = JSON.stringify(kept);
    const { success } = newRequestDraft.safeParse(JSON.parse(stored));
    expect(success).toBe(true);
  });

  it("is dropped when a newer version of Reflet cannot read it", () => {
    expect(newRequestDraft.safeParse({ title: "Dark mode" }).success).toBe(
      false
    );
  });
});
