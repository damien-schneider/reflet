import { describe, expect, it } from "vitest";
import { aMonitor } from "@/features/status/__tests__/monitor-fixture";
import {
  draftFromMonitor,
  monitorChanges,
  NEW_MONITOR_DRAFT,
  nameFromUrl,
  nameProblemOf,
  newMonitorFromDraft,
  probeFromDraft,
  suggestSlowThreshold,
} from "@/features/status/lib/health/monitor-draft";

const fromUrl = (url: string) =>
  newMonitorFromDraft({ ...NEW_MONITOR_DRAFT, url });

describe("a new monitor", () => {
  it("adds https to a bare host even when it starts with “http”", () => {
    expect(fromUrl("httpbin.org/get")).toMatchObject({
      name: "httpbin.org/get",
      url: "https://httpbin.org/get",
    });
  });

  it("drops only a leading www from the suggested name", () => {
    expect(fromUrl("https://newwww.example.com/").name).toBe(
      "newwww.example.com"
    );
    expect(nameFromUrl("https://www.example.com/")).toBe("example.com");
  });

  it("stays inside the team until somebody publishes it", () => {
    expect(fromUrl("api.example.com").isPublic).toBe(false);
  });

  it("needs a name people know once visitors read it", () => {
    const asked = (isPublic: boolean, name: string) =>
      nameProblemOf({ isPublic, name });
    expect(asked(false, "")).toBeNull();
    expect(asked(false, "api.example.com")).toBeNull();
    expect(asked(true, " ")).toContain("such as Website");
    expect(asked(true, "api.example.com/health")).toContain(
      "instead of the address"
    );
    expect(asked(true, "Public API")).toBeNull();
  });

  it("asks with GET when it has to read the page", () => {
    const draft = {
      ...NEW_MONITOR_DRAFT,
      method: "HEAD" as const,
      url: "a.co",
    };
    expect(probeFromDraft(draft).method).toBe("HEAD");
    expect(probeFromDraft({ ...draft, keyword: "ok" }).method).toBe("GET");
  });

  it("suggests a slow threshold with room for a busy hour", () => {
    expect(suggestSlowThreshold(142)).toBe(500);
    expect(suggestSlowThreshold(400)).toBe(2000);
    expect(suggestSlowThreshold(9000)).toBe(0);
  });
});

describe("monitorChanges", () => {
  const monitor = aMonitor({
    bodyKeyword: "healthy",
    expectedStatusCodes: [200, 204],
    groupName: "Core",
  });

  it("sends nothing when nothing changed", () => {
    expect(monitorChanges(monitor, draftFromMonitor(monitor))).toEqual({});
  });

  it("renames it and takes it out of its group, and leaves the rest alone", () => {
    expect(
      monitorChanges(monitor, {
        ...draftFromMonitor(monitor),
        groupName: "",
        name: "  Public API ",
      })
    ).toEqual({ groupName: null, name: "Public API" });
  });

  it("clears a check with null", () => {
    expect(
      monitorChanges(monitor, {
        ...draftFromMonitor(monitor),
        keyword: "",
        statusCodes: "",
      })
    ).toEqual({ bodyKeyword: null, expectedStatusCodes: null });
  });
});
