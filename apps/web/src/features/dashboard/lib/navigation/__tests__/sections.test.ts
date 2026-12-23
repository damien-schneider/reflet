import { describe, expect, it } from "vitest";
import {
  findActivePage,
  findActiveSection,
  sectionsIn,
  workspaceSections,
} from "@/features/dashboard/lib/navigation/sections";

const asAdmin = workspaceSections({ isAdmin: true, slug: "acme" });
const asMember = workspaceSections({ isAdmin: false, slug: "acme" });
const labels = (sections: readonly { label: string }[]) =>
  sections.map(({ label }) => label);

describe("the sections of a workspace", () => {
  it("follow the order of the work", () => {
    expect(labels(sectionsIn(asAdmin, "hear"))).toEqual([
      "Inbox",
      "Feedback",
      "Surveys",
    ]);
    expect(labels(sectionsIn(asAdmin, "decide"))).toEqual(["Roadmap"]);
    expect(labels(sectionsIn(asAdmin, "tell"))).toEqual([
      "Changelog",
      "Status",
    ]);
    expect(labels(sectionsIn(asAdmin, "manage"))).toEqual([
      "Developers",
      "Settings",
    ]);
  });

  it("leave out what a member cannot open", () => {
    expect(labels(asMember)).toEqual([
      "Feedback",
      "Surveys",
      "Roadmap",
      "Changelog",
      "Status",
      "Developers",
      "Settings",
    ]);
  });

  it("open on the first page a person can see", () => {
    const hrefOf = (sections: typeof asAdmin) =>
      sections.find(({ id }) => id === "developers")?.href;
    expect(hrefOf(asAdmin)).toBe("/dashboard/acme/in-app");
    expect(hrefOf(asMember)).toBe("/dashboard/acme/project/agents");
  });

  it("have a key of their own", () => {
    const keys = asAdmin.map(({ goKey }) => goKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("the page you are on", () => {
  it.each([
    ["/dashboard/acme", "Feedback", "All requests"],
    ["/dashboard/acme/feedback/j57abc", "Feedback", "All requests"],
    ["/dashboard/acme/feedback/review", "Feedback", "Review"],
    ["/dashboard/acme/changelog/r1/edit", "Changelog", "Releases"],
    ["/dashboard/acme/roadmap", "Roadmap", "Roadmap"],
    ["/dashboard/acme/project/api-keys", "Developers", "Keys"],
    ["/dashboard/acme/project/members", "Settings", "Members"],
    ["/dashboard/acme/trash", "Feedback", "Trash"],
  ])("%s is %s, %s", (pathname, sectionLabel, pageLabel) => {
    const section = findActiveSection(asAdmin, pathname);
    expect(section?.label).toBe(sectionLabel);
    expect(findActivePage(section?.pages ?? [], pathname)?.label).toBe(
      pageLabel
    );
  });

  it("is none for the account and for another workspace", () => {
    expect(findActiveSection(asAdmin, "/dashboard/account")).toBeUndefined();
    expect(findActiveSection(asAdmin, "/dashboard/acme-labs")).toBeUndefined();
  });
});
