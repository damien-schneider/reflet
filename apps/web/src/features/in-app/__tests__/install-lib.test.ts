import { describe, expect, it } from "vitest";
import {
  installCommand,
  scriptTag,
} from "@/features/in-app/lib/install-snippets";
import type { InstallStatus } from "@/features/in-app/lib/install-state";
import {
  installSummary,
  seenLabel,
  siteToOpen,
} from "@/features/in-app/lib/install-state";

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;

const status = (edits: Partial<InstallStatus>): InstallStatus => ({
  expectedHost: null,
  firstReport: null,
  lastSeen: null,
  publicKeyActive: true,
  refusedHost: null,
  ...edits,
});

describe("where the install stands", () => {
  it("names the site it waits for", () => {
    expect(installSummary(undefined)).toContain("from your app yet");
    expect(installSummary(status({ expectedHost: "app.acme.com" }))).toContain(
      "from app.acme.com yet"
    );
  });

  it("does not promise a minute it cannot know", () => {
    expect(seenLabel(NOW - HOUR / 2, NOW)).toBe("in the last hour");
    expect(seenLabel(NOW - 3 * HOUR, NOW)).toBe("3 hours ago");
  });

  it("does not send anybody to a pattern", () => {
    expect(siteToOpen("app.acme.com")).toBe("app.acme.com");
    expect(siteToOpen("*.acme.com")).toBe("your app");
    expect(siteToOpen(null)).toBe("your app");
  });
});

it("puts the workspace’s own key in both snippets", () => {
  expect(installCommand("fb_pub_1")).toBe(
    "npx reflet-cli init --public-key fb_pub_1 --yes"
  );
  expect(scriptTag("fb_pub_1")).toContain('data-public-key="fb_pub_1"');
  expect(scriptTag("fb_pub_1")).toContain("/widget/reflet-feedback.v1.js");
});
