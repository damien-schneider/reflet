import { expect, it, vi } from "vitest";
import {
  portalLookCss,
  portalLookVars,
} from "@/features/portal-settings/lib/portal-look";
import type { PortalValues } from "@/features/portal-settings/lib/portal-values";
import {
  canSavePortal,
  toPortalDraft,
} from "@/features/portal-settings/lib/portal-values";

vi.mock("next/font/local", () => ({
  default: () => ({ style: { fontFamily: "TestInter" } }),
}));

const VALUES: PortalValues = {
  buttonColor: "#123456",
  corners: 14,
  cover: "none",
  coverStorageId: null,
  coverUrl: "https://files.test/old.png",
  font: "inter",
  headline: "What could we improve?",
  hideBadge: true,
  logo: null,
  spacing: 16,
};

it("previews on Free what visitors of a Free portal get", () => {
  expect(toPortalDraft(VALUES, true)).toMatchObject({
    hideBranding: true,
    primaryColor: "#123456",
  });
  const free = toPortalDraft(VALUES, false);
  expect(free.hideBranding).toBe(false);
  expect(free.primaryColor).toBeUndefined();
});

it("holds back a wrong color, except on Free where nobody can change it", () => {
  const wrong = { ...VALUES, buttonColor: "#12345" };
  expect(canSavePortal(VALUES, true)).toBe(true);
  expect(canSavePortal(wrong, true)).toBe(false);
  expect(canSavePortal(wrong, false)).toBe(true);
});

it("sends a cover image only when the cover is an image", () => {
  expect(toPortalDraft(VALUES, true).portal.coverUrl).toBeNull();
  expect(
    toPortalDraft({ ...VALUES, cover: "image" }, true).portal.coverUrl
  ).toBe("https://files.test/old.png");
});

it("moves every corner together, and leaves the theme alone at 14", () => {
  const { portal } = toPortalDraft(VALUES, true);
  const vars = portalLookVars({ portal });
  expect(vars).toMatchObject({
    "--portal-spacing": "16px",
    "--radius-2xl": "24px",
    "--radius-lg": "12px",
  });
  expect(vars["--font-sans"]).toContain("TestInter");
  expect(portalLookVars({ portal: { ...portal, corners: 0 } })).toMatchObject({
    "--radius-2xl": "0px",
  });
});

it("colors the main button of both modes, and only with a real color", () => {
  const { portal } = toPortalDraft(VALUES, true);
  const css = portalLookCss({ portal, primaryColor: "#1a237e" });
  expect(css).toContain(":not(.dark){--highlight");
  expect(css).toContain("--primary:#1a237e;--primary-foreground:#ffffff");
  expect(css.split(".dark{")[1]).not.toContain("#1a237e");
  expect(
    portalLookCss({ portal, primaryColor: "#fff}body{color:red" })
  ).not.toContain("color:red");
  expect(portalLookCss({ portal, primaryColor: undefined })).not.toContain(
    "--primary:"
  );
});
