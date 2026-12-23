import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PAGE_NAMES,
  pageLink,
} from "@/features/dashboard/lib/navigation/page-names";
import { tabNameAt } from "@/features/dashboard/lib/navigation/tab-name";

const ROUTES = path.resolve("app/(app)/dashboard/[orgSlug]");
const ROUTE_GROUP = /\/\([^)]+\)/g;
const PARAM = /\[[^\]]+\]/g;

/** A former address only sends people on, so it returns no page. */
const showsPage = (file: string): boolean =>
  readFileSync(path.join(ROUTES, file), "utf8").includes("return ");

/** "/feedback/[feedbackId]/page.tsx" is the address "/feedback/*". */
const addressOf = (file: string): string => {
  const folder = path.dirname(file);
  return folder === "."
    ? ""
    : `/${folder}`.replace(ROUTE_GROUP, "").replace(PARAM, "*");
};

const addresses = readdirSync(ROUTES, { encoding: "utf8", recursive: true })
  .filter((file) => path.basename(file) === "page.tsx" && showsPage(file))
  .map(addressOf);

describe("the names of the pages", () => {
  it("cover every page of a workspace and nothing else", () => {
    expect(addresses.toSorted()).toEqual(Object.keys(PAGE_NAMES).toSorted());
  });

  it("give a crumb its address and its name", () => {
    expect(pageLink("acme", "/changelog")).toEqual({
      href: "/dashboard/acme/changelog",
      label: "Releases",
    });
  });
});

describe("the name in the browser tab", () => {
  it.each([
    ["/dashboard/acme", "All requests"],
    ["/dashboard/acme/", "All requests"],
    ["/dashboard/acme/inbox", "Inbox"],
    ["/dashboard/acme/feedback/review", "Review"],
    ["/dashboard/acme/project/billing", "Billing"],
    ["/dashboard/acme/nowhere", "Page not found"],
    ["/dashboard/account", "Your account"],
    ["/dashboard/workspaces", "Workspaces"],
    ["/dashboard", "Workspaces"],
  ])("of %s is %s", (pathname, name) => {
    expect(tabNameAt(pathname)).toMatchObject({ isAboutOneThing: false, name });
  });

  it.each([
    ["/dashboard/acme/feedback/j57abc", "Request"],
    ["/dashboard/acme/surveys/s1", "Survey"],
    ["/dashboard/acme/surveys/s1/responses", "Responses"],
    ["/dashboard/acme/changelog/r1/edit", "Release"],
    ["/dashboard/acme/changelog/new", "New release"],
  ])("leaves %s to the page, and is %s until it is here", (pathname, name) => {
    expect(tabNameAt(pathname)).toMatchObject({ isAboutOneThing: true, name });
  });
});
