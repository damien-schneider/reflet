import { UNTITLED_RELEASE_TITLE } from "@reflet/backend/convex/changelog/release_text";
import { describe, expect, it } from "vitest";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import {
  groupReleases,
  isMissed,
  peopleText,
  releaseLine,
  releasesSentence,
} from "@/features/changelog/lib/releases/release-copy";
import { toId } from "@/lib/convex-helpers";

const NOW = new Date(2026, 0, 7, 15).getTime();
const TOMORROW = new Date(2026, 0, 8, 9).getTime();

const row = (fields: Partial<ReleaseRow> = {}): ReleaseRow => ({
  author: null,
  createdAt: 0,
  excerpt: "Search finds it.",
  hasPendingDraft: false,
  id: toId("releases", "rel_1"),
  origin: "written",
  requestCount: 0,
  title: "Faster search",
  updatedAt: 0,
  ...fields,
});

const people = { emailsEnabled: true, isPartial: false, subscriberCount: 218 };
const readers = { isPublic: true, subscribers: people };

const textOf = (
  fields: Partial<ReleaseRow>,
  heard: Parameters<typeof releaseLine>[1] = readers
) => releaseLine(row(fields), heard, NOW).text;

describe("the line under a draft", () => {
  it("says what is missing", () => {
    expect(textOf({ excerpt: "", title: UNTITLED_RELEASE_TITLE })).toBe(
      "Needs a title and a text."
    );
    expect(textOf({ excerpt: "" })).toBe("Needs a text.");
    expect(textOf({ title: UNTITLED_RELEASE_TITLE })).toBe(
      "Needs a title. Search finds it."
    );
  });

  it("puts a waiting rewrite first", () => {
    expect(textOf({ hasPendingDraft: true })).toContain("waiting");
  });
});

describe("the line under a scheduled release", () => {
  it("names who gets the email", () => {
    expect(textOf({ requestCount: 2, scheduledPublishAt: TOMORROW })).toBe(
      "The email goes to 218 people and everyone who asked on Jan 8 at 9:00 am."
    );
  });

  it("names the team alone in a private workspace", () => {
    expect(
      textOf(
        { requestCount: 2, scheduledPublishAt: TOMORROW },
        { isPublic: false, subscribers: { ...people, subscriberCount: 4 } }
      )
    ).toBe(
      "The email goes to 4 people and everyone on your team who asked on Jan 8 at 9:00 am."
    );
  });

  it("does not promise silence before everybody was counted", () => {
    const uncounted = { ...people, isPartial: true, subscriberCount: 0 };
    expect(
      textOf(
        { scheduledPublishAt: TOMORROW },
        { isPublic: true, subscribers: uncounted }
      )
    ).toBe("The email goes to your subscribers on Jan 8 at 9:00 am.");
  });

  it("respects the switches it was scheduled with", () => {
    const announcement = {
      emailSubscribers: false,
      moveRequestsTo: null,
      notifyVoters: false,
      pushToGithub: false,
    };
    expect(textOf({ announcement, scheduledPublishAt: TOMORROW })).toContain(
      "without an email"
    );
  });

  it("promises no email on the free plan", () => {
    expect(
      textOf(
        { scheduledPublishAt: TOMORROW },
        { isPublic: true, subscribers: { ...people, emailsEnabled: false } }
      )
    ).toContain("Release emails need Pro.");
  });

  it("warns when the moment passed without a publish", () => {
    const late = row({ scheduledPublishAt: NOW - 3_600_000 });
    expect(isMissed(late, NOW)).toBe(true);
    expect(releaseLine(late, readers, NOW).isWarning).toBe(true);
  });
});

describe("the line under a published release", () => {
  it("only says sent once emails left", () => {
    expect(textOf({ publishedAt: 1 })).toBe("Search finds it.");
    expect(textOf({ publishedAt: 1, sentCount: 1 })).toBe("Sent to 1 person");
  });

  it("warns about a release GitHub did not take", () => {
    expect(
      releaseLine(row({ githubPushStatus: "failed", publishedAt: 1 }), readers)
        .isWarning
    ).toBe(true);
  });
});

describe("the page", () => {
  const list = {
    hasMorePublished: false,
    published: [row({ publishedAt: 1 })],
    unpublished: [row(), row({ scheduledPublishAt: TOMORROW })],
  };

  it("keeps drafts and scheduled releases apart", () => {
    const { drafts, published, scheduled } = groupReleases(list);
    expect([drafts, published, scheduled].map(({ length }) => length)).toEqual([
      1, 1, 1,
    ]);
  });

  it("starts with who listens and what is next", () => {
    expect(releasesSentence(readers, groupReleases(list), NOW)).toBe(
      "218 people get release emails. The next one goes out Jan 8."
    );
  });

  it("says that nobody listens only when everybody was counted", () => {
    const sentence = (isPartial: boolean) =>
      releasesSentence(
        {
          isPublic: true,
          subscribers: { ...people, isPartial, subscriberCount: 0 },
        },
        groupReleases({ ...list, unpublished: [] }),
        NOW
      );
    expect(sentence(false)).toBe(
      "Nobody subscribed to your release emails yet."
    );
    expect(sentence(true)).toBe("Your subscribers get release emails.");
  });

  it("never promises readers outside a private workspace", () => {
    const nothing = groupReleases({
      hasMorePublished: false,
      published: [],
      unpublished: [],
    });
    const sentence = (isPublic: boolean) =>
      releasesSentence(
        {
          isPublic,
          subscribers: {
            emailsEnabled: false,
            isPartial: false,
            subscriberCount: 0,
          },
        },
        nothing,
        NOW
      );
    expect(sentence(true)).toBe(
      "Everyone can read them on your changelog. Release emails need Pro."
    );
    expect(sentence(false)).toBe(
      "Your workspace is private, so only your team can read them."
    );
  });

  it("writes one person and a rounded number the way people do", () => {
    expect(peopleText(1)).toBe("1 person");
    expect(peopleText(3000, true)).toBe("3,000+ people");
  });
});
