import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NearbyPages } from "@/features/not-found/components/nearby-pages";
import { closestPages } from "@/features/not-found/lib/closest-pages";
import { knownPages, USUAL_PAGES } from "@/features/not-found/lib/known-pages";

const page = (href: string) => ({ description: "", href, title: href });

const PAGES = [
  page("/docs/webhooks"),
  page("/docs/api"),
  page("/docs/sdk/react-hooks"),
  page("/pricing"),
  page("/blog/canny-vs-reflet"),
];

const suggest = (path: string) =>
  closestPages(path, PAGES).map(({ href }) => href);

describe("closestPages", () => {
  it("forgives a typo", () => {
    expect(suggest("/pricng")).toEqual(["/pricing"]);
  });

  it("finds a page under its old place", () => {
    expect(suggest("/documentation/webhook")[0]).toBe("/docs/webhooks");
    expect(suggest("/react-hooks")[0]).toBe("/docs/sdk/react-hooks");
  });

  it("says nothing rather than something far away", () => {
    expect(suggest("/xyzzy/42")).toEqual([]);
    expect(suggest("/")).toEqual([]);
  });

  it("gives three at most", () => {
    expect(suggest("/docs").length).toBeLessThanOrEqual(3);
  });
});

describe("NearbyPages", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("offers the page that was probably meant", () => {
    window.history.replaceState(null, "", "/docs/webhoks");
    render(<NearbyPages pages={PAGES} usual={USUAL_PAGES} />);

    expect(
      screen.getByRole("heading", { name: "Were you looking for this?" })
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link")[0]).toHaveAttribute(
      "href",
      "/docs/webhooks"
    );
  });

  it("offers the usual pages when nothing is close", () => {
    window.history.replaceState(null, "", "/xyzzy");
    render(<NearbyPages pages={PAGES} usual={USUAL_PAGES} />);

    expect(screen.getAllByRole("link")).toHaveLength(USUAL_PAGES.length);
  });

  it("knows the posts of the blog by their titles", () => {
    expect(knownPages()).toContainEqual(
      expect.objectContaining({
        href: "/blog/b2b-saas-feedback",
        title: "Product feedback for B2B software",
      })
    );
  });

  it("never lists a page twice", () => {
    const hrefs = knownPages().map(({ href }) => href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});
