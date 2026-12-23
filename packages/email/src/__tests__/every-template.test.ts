import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import {
  ACME,
  CUSTOMER_TEMPLATES,
  TEAM_TEMPLATES,
  UNBRANDED_TEMPLATES,
} from "./template-list";

const REFLET_LINK = "https://www.reflet.app";
const HREF = /href="([^"]*)"/g;
const SRC = /src="([^"]*)"/g;
const BUTTON = /class="rf-button"/g;
const PRELOAD_ONLY = /<link rel="preload"[^>]*>/g;

const attributes = (html: string, pattern: RegExp): string[] =>
  [...html.matchAll(pattern)].map(([, value]) => value ?? "");

describe.each([...CUSTOMER_TEMPLATES, ...TEAM_TEMPLATES])(
  "the $name email",
  ({ email }) => {
    it("only has absolute links and pictures", async () => {
      const html = await render(email);
      const links = attributes(html, HREF);

      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        expect(link).toMatch(/^(https:\/\/|mailto:)/);
      }
      for (const picture of attributes(html, SRC)) {
        expect(picture).toMatch(/^https:\/\//);
      }
    });

    it("asks for one thing at most", async () => {
      const html = await render(email);

      expect(attributes(html, BUTTON).length).toBeLessThanOrEqual(1);
    });

    it("stays readable in dark mode", async () => {
      const html = await render(email);

      expect(html).toContain('content="light dark" name="color-scheme"');
      expect(html).toContain("@media (prefers-color-scheme: dark)");
      expect(html).toContain(".rf-card { background-color: #292A24");
      expect(html).toContain(".rf-ground td { background-color: transparent");
    });

    it("names no made-up value", async () => {
      const text = await render(email, { plainText: true });

      expect(text).not.toMatch(/undefined|null|NaN|\[object/);
    });
  }
);

describe.each(CUSTOMER_TEMPLATES)("the $name email", ({ email }) => {
  it("comes from the workspace, with a small Reflet mention", async () => {
    const html = (await render(email)).replaceAll(PRELOAD_ONLY, "");

    expect(html).toContain(ACME.organizationLogo);
    expect(html).toContain("Sent with");
    expect(html.split(`"${REFLET_LINK}"`)).toHaveLength(2);
    expect(html).not.toContain("support@reflet.app");
  });
});

describe.each(UNBRANDED_TEMPLATES)("the $name email", ({ email }) => {
  it("does not name Reflet when the workspace hides its branding", async () => {
    const text = await render(email, { plainText: true });

    expect(text).not.toContain("Reflet");
  });
});

describe.each(TEAM_TEMPLATES)("the $name email", ({ email }) => {
  it("comes from Reflet and says where it is", async () => {
    const text = await render(email, { plainText: true });

    expect(text).toContain("Reflet · Paris, France");
  });
});

describe("unsubscribing", () => {
  it.each(["changelog", "shipped request", "incident", "maintenance"])(
    "is one link away in the %s email",
    async (name) => {
      const template = CUSTOMER_TEMPLATES.find((entry) => entry.name === name);
      const html = await render(template?.email);

      expect(html).toMatch(
        /href="https:\/\/example\.com\/unsubscribe"[^>]*>Unsubscribe</
      );
    }
  );

  it("is one link away in the weekly digest", async () => {
    const digest = TEAM_TEMPLATES.find(({ name }) => name === "weekly digest");
    const html = await render(digest?.email);

    expect(html).toMatch(
      /href="https:\/\/example\.com\/unsubscribe"[^>]*>Manage email/
    );
  });
});
