import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { stubViewport } from "@/features/marketing/__tests__/browser-stubs";
import { CookiesDocument } from "@/features/marketing/legal/cookies-document";
import { PrivacyDocument } from "@/features/marketing/legal/privacy-document";
import { TermsDocument } from "@/features/marketing/legal/terms-document";

beforeAll(stubViewport);

const sectionTitles = () =>
  screen
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

describe("legal documents", () => {
  it.each([
    ["terms", TermsDocument, 19],
    ["privacy", PrivacyDocument, 10],
    ["cookies", CookiesDocument, 9],
  ] as const)("numbers every section of %s once", (_name, Document, count) => {
    render(<Document title="Document" />);
    expect(sectionTitles().map((title) => Number.parseInt(title, 10))).toEqual(
      Array.from({ length: count }, (_, index) => index + 1)
    );
  });

  it.each([
    ["terms", TermsDocument],
    ["privacy", PrivacyDocument],
    ["cookies", CookiesDocument],
  ] as const)("has every section of the contents of %s", (_name, Document) => {
    const { container } = render(<Document title="Document" />);
    const contents = within(
      screen.getByRole("navigation", { name: "Contents" })
    ).getAllByRole("link");
    expect(contents.map((link) => link.textContent)).toEqual(sectionTitles());
    for (const link of contents) {
      const id = link.getAttribute("href")?.slice(1);
      expect(container.querySelectorAll(`[id="${id}"]`), id).toHaveLength(1);
    }
  });

  it("says what changed since the version before", () => {
    render(<TermsDocument title="Terms of service" />);
    expect(
      screen.getByText("What changed since February 20, 2026:")
    ).toBeInTheDocument();
  });

  it("states the limits of Free that the backend enforces", () => {
    render(<TermsDocument title="Terms of service" />);
    const { maxFeedback, maxMembers } = PLAN_LIMITS.free;
    expect(
      screen.getByText(`Maximum ${maxMembers} members per workspace`)
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Maximum ${maxFeedback} requests`)
    ).toBeInTheDocument();
    expect(screen.queryByText("No API access")).not.toBeInTheDocument();
  });

  it("lists every service that sees data, wherever another page names it", () => {
    const { unmount } = render(<PrivacyDocument title="Privacy policy" />);
    const named = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0]?.textContent);
    unmount();
    expect(named).toEqual(
      expect.arrayContaining(["Convex", "Vercel", "Stripe", "PostHog", "Umami"])
    );
  });

  it.each([
    ["github_connect_context", /^1 hour/],
    ["better-auth.state", /^5 minutes/],
    ["Interrupted action", /^One hour at most.*close the sign-in$/],
    ["Unsent text", /close the tab or sign out/],
    ["Place in the list", /close the tab or sign out/],
    ["Keyboard shortcuts", /until you clear/i],
    ["Hidden button", /number of days/],
  ])("says how long %s stays in the browser", (name, duration) => {
    render(<CookiesDocument title="Cookie policy" />);
    const row = screen
      .getAllByRole("row")
      .find((candidate) => within(candidate).queryByText(name));
    expect(
      within(row ?? document.body)
        .getAllByRole("cell")
        .at(-1)
    ).toHaveTextContent(duration);
  });

  it("links the three documents and marks the one you read", () => {
    render(<TermsDocument title="Terms of service" />);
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
});
