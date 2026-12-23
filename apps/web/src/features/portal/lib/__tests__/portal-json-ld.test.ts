import { describe, expect, it } from "vitest";
import {
  breadcrumbJsonLd,
  ideaJsonLd,
  releaseJsonLd,
} from "@/features/portal/lib/portal-json-ld";
import { BASE_URL } from "@/lib/seo-config";

const idea = {
  authorName: null,
  commentCount: 2,
  createdAt: Date.UTC(2027, 0, 8),
  id: "f1",
  text: "",
  title: "Dark theme",
  votes: -3,
};

describe("structured data", () => {
  it("points at the host the page is read from", () => {
    expect(ideaJsonLd({ slug: "acme" }, idea).url).toBe(
      `${BASE_URL}/acme/feedback/f1`
    );
    expect(ideaJsonLd({ domain: "ideas.acme.example" }, idea).url).toBe(
      "https://ideas.acme.example/feedback/f1"
    );
  });

  it("claims no likes below zero and names nobody who has no name", () => {
    const data = ideaJsonLd({ slug: "acme" }, idea);
    expect(data.interactionStatistic[0]?.userInteractionCount).toBe(0);
    expect(data.author.name).toBe("Someone");
    expect(data.text).toBe("Dark theme");
  });

  it("numbers the way back from one", () => {
    const { itemListElement } = breadcrumbJsonLd({ slug: "acme" }, [
      { name: "Acme", path: "" },
      { name: "Changelog", path: "/changelog" },
    ]);
    expect(itemListElement.map(({ position }) => position)).toEqual([1, 2]);
  });

  it("dates a release by the day it went out", () => {
    expect(
      releaseJsonLd(
        { slug: "acme" },
        {
          id: "r1",
          organizationName: "Acme",
          publishedAt: Date.UTC(2027, 0, 8),
          title: "Exports",
        }
      ).datePublished
    ).toBe("2027-01-08T00:00:00.000Z");
  });
});
