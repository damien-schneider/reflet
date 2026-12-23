import { describe, expect, it } from "vitest";
import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import {
  isNarrowed,
  NO_FILTERS,
  OWNER_ME,
  OWNER_NONE,
  readFilters,
  requestMatcher,
  writeFilters,
} from "@/features/feedback/requests/filters/request-filters";
import {
  customer,
  teammate,
  visitor,
} from "@/features/feedback/testing/people";
import { row, tag } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";

const read = (search: string) => readFilters(new URLSearchParams(search));
const write = (search: string, change: Partial<RequestFilters>) => {
  const params = new URLSearchParams(search);
  return writeFilters(params, { ...readFilters(params), ...change }).toString();
};

describe("the address of the list", () => {
  it("shows everything, what waits for an answer first, when it says nothing", () => {
    expect(read("")).toEqual(NO_FILTERS);
  });

  it("keeps the links people saved before the redesign", () => {
    expect(
      read("status=s1,s2&tag=t1&sort=newest&hide_completed=0&q=dark")
    ).toEqual({
      ...NO_FILTERS,
      query: "dark",
      showsDone: true,
      sort: "newest",
      stageIds: ["s1", "s2"],
      tagIds: ["t1"],
    });
  });

  it("falls back when it carries something unknown", () => {
    expect(read("sort=loudest&audience=robots")).toEqual(NO_FILTERS);
  });

  it("leaves out what is the default and keeps what it does not know", () => {
    expect(write("view=feed&sort=newest", { sort: "waiting" })).toBe(
      "view=feed"
    );
    expect(write("audience=team", { audience: "everyone" })).toBe("");
  });

  it("replaces the old single tag with the list of tags", () => {
    expect(write("tag=t1", { tagIds: ["t1", "t2"] })).toBe("tags=t1%2Ct2");
    expect(write("tag=t1", { tagIds: [] })).toBe("");
  });
});

describe("which requests stay", () => {
  const matches = (
    change: Parameters<typeof row>[1],
    filters: Partial<RequestFilters>
  ) =>
    requestMatcher({ ...NO_FILTERS, ...filters }, "user-me")(row("r1", change));

  it("searches the words, the person and the company, in any order", () => {
    expect(matches({}, { query: "reports DARK" })).toBe(true);
    expect(matches({}, { query: "halcyon ada" })).toBe(true);
    expect(matches({}, { query: "dark billing" })).toBe(false);
  });

  it("knows whose request it is", () => {
    expect(matches({ author: visitor() }, { audience: "customers" })).toBe(
      true
    );
    expect(matches({ author: teammate() }, { audience: "customers" })).toBe(
      false
    );
    expect(matches({ author: teammate() }, { audience: "team" })).toBe(true);
    expect(matches({ author: customer() }, { audience: "team" })).toBe(false);
  });

  it("tells what waits for approval from what stays private", () => {
    const pending = { isApproved: false };
    const secret = { isApproved: false, isInternal: true };
    expect(matches(pending, { audience: "pending" })).toBe(true);
    expect(matches(secret, { audience: "pending" })).toBe(false);
    expect(matches(secret, { audience: "private" })).toBe(true);
  });

  it("finds mine, nobody’s and those of a colleague", () => {
    expect(matches({ assigneeId: "user-me" }, { owner: OWNER_ME })).toBe(true);
    expect(matches({}, { owner: OWNER_ME })).toBe(false);
    expect(matches({}, { owner: OWNER_NONE })).toBe(true);
    expect(matches({ assigneeId: "user-2" }, { owner: "user-2" })).toBe(true);
  });

  it("takes any of the chosen stages and any of the chosen tags", () => {
    const tags = [tag("t1", "Reports")];
    expect(matches({ tags }, { tagIds: ["t1", "t9"] })).toBe(true);
    expect(matches({ tags }, { tagIds: ["t9"] })).toBe(false);
    const planned = {
      organizationStatusId: toId("organizationStatuses", "planned"),
    };
    expect(matches(planned, { stageIds: ["planned", "open"] })).toBe(true);
    expect(matches(planned, { stageIds: ["open"] })).toBe(false);
  });
});

describe("a narrowed list", () => {
  it("is one that hides something, not one in another order", () => {
    expect(isNarrowed(NO_FILTERS)).toBe(false);
    expect(isNarrowed({ ...NO_FILTERS, sort: "oldest" })).toBe(false);
    expect(isNarrowed({ ...NO_FILTERS, query: "  " })).toBe(false);
    expect(isNarrowed({ ...NO_FILTERS, query: "dark" })).toBe(true);
    expect(isNarrowed({ ...NO_FILTERS, owner: OWNER_NONE })).toBe(true);
  });
});
