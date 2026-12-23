import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { describe, expect, it, vi } from "vitest";
import type { SearchSources } from "@/features/command-palette/lib/arrange-groups";
import { arrangeGroups } from "@/features/command-palette/lib/arrange-groups";
import type { ContentResults } from "@/features/command-palette/lib/rows/content-rows";
import {
  sectionPages,
  workspacePages,
} from "@/features/command-palette/lib/rows/page-rows";
import { workspaceItems } from "@/features/command-palette/lib/rows/workspace-rows";
import { parseSearch } from "@/features/command-palette/lib/search-scope";
import { workspaceSections } from "@/features/dashboard/lib/navigation/sections";

const NOTHING = { hasMore: false, items: [] };
const EMPTY: ContentResults = {
  conversations: NOTHING,
  people: NOTHING,
  releases: NOTHING,
  requests: NOTHING,
  surveys: NOTHING,
};
const DARK_MODE: ContentResults["requests"] = {
  hasMore: false,
  items: [
    {
      id: "r1" as Id<"feedback">,
      snippet: "We work nights.",
      stage: { color: "gray", name: "Planned" },
      status: "planned",
      title: "Dark mode",
    },
  ],
};

const sections = workspaceSections({ isAdmin: true, slug: "acme" });

const arrange = (query: string, results?: ContentResults, slug = "acme") => {
  const search = parseSearch(query);
  const sources: SearchSources = {
    actions: [],
    content: results ? { results, search } : null,
    onAddRequest: vi.fn<(title: string) => void>(),
    pages: workspacePages(sections),
    startPages: sectionPages(sections),
    workspaces: workspaceItems([{ name: "Globex", slug: "globex" }]),
  };
  return arrangeGroups(search, sources, slug);
};

const outline = (query: string, results?: ContentResults) =>
  arrange(query, results).map(
    ({ label, rows }) =>
      `${label}: ${rows.map(({ title }) => title).join(", ")}`
  );

describe("the groups of a search", () => {
  it("start with every section before anything is typed", () => {
    expect(outline("")).toEqual([
      "Go to: Inbox, Feedback, Surveys, Roadmap, Changelog, Status, Developers, Settings",
    ]);
  });

  it("put a page first when its name starts with the words", () => {
    expect(outline("bill")).toEqual(["Go to: Billing"]);
  });

  it.each([
    ["custom domain", "Domains"],
    ["logo", "Portal appearance"],
    ["cli", "Agents and CLI"],
    ["invoice", "Billing"],
  ])("find a page by what it is about: %s", (query, page) => {
    expect(outline(query)).toEqual([`Pages and actions: ${page}`]);
  });

  it("put what customers said before what is only about it", () => {
    expect(outline("dark", { ...EMPTY, requests: DARK_MODE })).toEqual([
      "Feedback: Dark mode",
    ]);
  });

  it("offer to add a request nobody wrote yet", () => {
    const [group] = arrange("Zebra crossing", EMPTY);
    expect(group?.rows[0]).toMatchObject({
      title: "Add “Zebra crossing” as a request",
      verb: "Add request",
    });
  });

  it("offer nothing to add while the answer is on its way", () => {
    expect(arrange("zebra crossing")).toEqual([]);
  });

  it("find another workspace by its name", () => {
    const [group] = arrange("glob");
    expect(group?.rows[0]?.target).toEqual({
      href: "/dashboard/globex",
      kind: "link",
    });
  });

  it("offer the rest of a long group, narrowed", () => {
    const requests = { ...DARK_MODE, hasMore: true };
    const [group] = arrange("dark", { ...EMPTY, requests });
    expect(group?.count).toBe("1+");
    expect(group?.rows.at(-1)?.target).toEqual({
      kind: "query",
      query: "feedback: dark",
    });
    expect(
      arrange("feedback: dark", { ...EMPTY, requests })[0]?.rows
    ).toHaveLength(1);
  });
});
