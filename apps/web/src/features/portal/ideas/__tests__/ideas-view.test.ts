import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { describe, expect, it } from "vitest";
import type {
  IdeaStage,
  IdeaTag,
} from "@/features/portal/ideas/list/ideas-view";
import {
  ideasArgs,
  isNarrowed,
  keepPlaces,
  readIdeasView,
} from "@/features/portal/ideas/list/ideas-view";

const id = <Table extends "organizations">(value: string) => value as Id<Table>;

const stage = (_id: string, semanticStatus: string) =>
  ({ _id, name: _id, semanticStatus }) as unknown as IdeaStage;
const tag = (_id: string) => ({ _id, name: _id }) as unknown as IdeaTag;

const choices = {
  organizationId: id<"organizations">("org"),
  stages: [
    stage("open", "open"),
    stage("planned", "planned"),
    stage("shipped", "completed"),
    stage("closed", "closed"),
  ],
  tags: [tag("mobile"), tag("billing")],
};

const read = (query: string) => readIdeasView(new URLSearchParams(query));

describe("readIdeasView", () => {
  it("opens on the most voted, with nothing hidden", () => {
    const view = read("");
    expect(view.sort).toBe("top");
    expect(isNarrowed(view)).toBe(false);
  });

  it("still understands links from before the redesign", () => {
    expect(read("sort=votes").sort).toBe("top");
    expect(read("sort=newest").sort).toBe("new");
    expect(read("tag=mobile&tags=billing,mobile").tagIds).toEqual([
      "billing",
      "mobile",
    ]);
  });

  it("falls back for a sort nobody knows", () => {
    expect(read("sort=random").sort).toBe("top");
  });
});

describe("ideasArgs", () => {
  it("leaves out a stage or a tag that is gone", () => {
    expect(ideasArgs(read("status=gone&tags=gone"), choices)).toEqual({
      limit: 20,
      organizationId: "org",
      sort: "top",
    });
  });

  it("hides what is finished only when no stage was chosen", () => {
    expect(ideasArgs(read("hide_completed=1"), choices).statusIds).toEqual([
      "open",
      "planned",
    ]);
    expect(
      ideasArgs(read("hide_completed=1&status=shipped"), choices).statusIds
    ).toEqual(["shipped"]);
  });

  it("does not search for spaces", () => {
    expect(ideasArgs(read("q=%20%20"), choices).search).toBeUndefined();
    expect(ideasArgs(read("q=%20dark"), choices).search).toBe("dark");
  });
});

describe("keepPlaces", () => {
  const ideas = (...ids: string[]) => ids.map((_id) => ({ _id }));

  it("keeps rows where they were when a vote changes the ranking", () => {
    expect(keepPlaces(["a", "b", "c"], ideas("c", "a", "b"))).toEqual(
      ideas("a", "b", "c")
    );
  });

  it("lets a new idea in where the server put it", () => {
    expect(keepPlaces(["a", "b"], ideas("b", "new", "a"))).toEqual(
      ideas("a", "new", "b")
    );
  });
});
