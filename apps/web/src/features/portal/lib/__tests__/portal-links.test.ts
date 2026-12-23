import { describe, expect, it } from "vitest";
import {
  portalLinks,
  portalSectionOf,
} from "@/features/portal/lib/portal-links";

describe("the pages of a portal", () => {
  it("live under the slug here and at the root of the customer’s domain", () => {
    expect(portalLinks("/acme").release("r1")).toBe("/acme/changelog/r1");
    expect(portalLinks("").release("r1")).toBe("/changelog/r1");
    expect(portalLinks("/acme").home).toBe("/acme");
    expect(portalLinks("").home).toBe("/");
  });

  it("belong to a section of the menu, whatever is under it", () => {
    expect(portalSectionOf("/acme/roadmap/milestones", "/acme")).toBe(
      "roadmap"
    );
    expect(portalSectionOf("/support/new", "")).toBe("support");
    expect(portalSectionOf("/acme/feedback/f1", "/acme")).toBe("feedback");
    expect(portalSectionOf("/acme", "/acme")).toBe("feedback");
  });

  it("leave the menu alone when they are about you", () => {
    expect(portalSectionOf("/acme/account", "/acme")).toBeNull();
  });

  it("are the same on the server, which sees the address behind a domain", () => {
    expect(portalSectionOf("/custom-domain/roadmap", "")).toBe("roadmap");
    expect(portalSectionOf("/custom-domain", "")).toBe("feedback");
  });

  it("does not mistake a workspace called status for the status page", () => {
    expect(portalSectionOf("/status", "/status")).toBe("feedback");
  });
});
