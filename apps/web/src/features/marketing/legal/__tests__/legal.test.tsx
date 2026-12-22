import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { stubViewport } from "@/features/marketing/__tests__/browser-stubs";
import { COOKIES_SECTIONS } from "@/features/marketing/legal/cookies-sections";
import { LegalDocument } from "@/features/marketing/legal/legal-document";
import { sectionId } from "@/features/marketing/legal/legal-section";
import { PRIVACY_SECTIONS } from "@/features/marketing/legal/privacy-sections";
import {
  TERMS_CHANGES,
  TERMS_INTRO,
  TERMS_SECTIONS,
} from "@/features/marketing/legal/terms-sections";

beforeAll(stubViewport);

const renderTerms = () =>
  render(
    <LegalDocument
      changes={TERMS_CHANGES}
      effectiveDate="December 22, 2026"
      intro={TERMS_INTRO}
      path="/terms"
      sections={TERMS_SECTIONS}
      title="Terms of service"
    />
  );

describe("legal documents", () => {
  it.each([
    ["terms", TERMS_SECTIONS, 19],
    ["privacy", PRIVACY_SECTIONS, 10],
    ["cookies", COOKIES_SECTIONS, 9],
  ] as const)("numbers every section of %s once", (_name, sections, count) => {
    expect(sections).toHaveLength(count);
    for (const [index, section] of sections.entries()) {
      expect(section.title.startsWith(`${index + 1}. `), section.title).toBe(
        true
      );
    }
    expect(new Set(sections.map(sectionId)).size).toBe(count);
  });

  it("states the limits of Free that the backend enforces", () => {
    renderTerms();
    const { maxFeedback, maxMembers } = PLAN_LIMITS.free;
    expect(
      screen.getByText(`Maximum ${maxMembers} team members per organization`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Maximum ${maxFeedback} feedback items`)
    ).toBeInTheDocument();
    expect(screen.queryByText("No API access")).not.toBeInTheDocument();
  });

  it("links the three documents and marks the one you read", () => {
    renderTerms();
    const documents = screen.getByRole("navigation", {
      name: "Legal documents",
    });
    expect(
      within(documents)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("aria-current")])
    ).toEqual([
      ["Terms", "page"],
      ["Privacy", null],
      ["Cookies", null],
    ]);
  });

  it("has every section of the contents on the page", () => {
    const { container } = renderTerms();
    for (const section of TERMS_SECTIONS) {
      const id = sectionId(section);
      expect(container.querySelector(`[id="${id}"]`), id).not.toBeNull();
      expect(
        container.querySelector(`a[href="#${id}"]`),
        section.title
      ).not.toBeNull();
    }
  });
});
