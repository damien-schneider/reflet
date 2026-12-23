import { describe, expect, it } from "vitest";
import { hearsLines } from "@/features/feedback/request/answer/reach/hears-lines";
import type { RequestReach } from "@/features/feedback/request/answer/reach/use-reach";
import { reach } from "@/features/feedback/testing/reach";
import { toId } from "@/lib/convex-helpers";

type Author = RequestReach["author"];

const textsOf = (
  change: Partial<Omit<RequestReach, "author">> & { author?: Partial<Author> },
  name: string | null = "Ada"
) => {
  const base = reach();
  return hearsLines({
    name,
    reach: { ...base, ...change, author: { ...base.author, ...change.author } },
    release: null,
  }).map(({ text }) => text);
};

describe("who hears about it", () => {
  it("counts the people a release email reaches", () => {
    expect(textsOf({})).toEqual([
      "Ada gets a notification when you change the stage.",
      "Ada and 11 people who voted or follow it get an email when a release ships it.",
    ]);
  });

  it("says that somebody without an account is not told", () => {
    const [move] = textsOf({
      author: { whyNoStageNotification: "no_account" },
    });
    expect(move).toBe(
      "Ada has no account here, so they won’t hear about a new stage."
    );
  });

  it("says that nobody outside hears about a request they cannot open", () => {
    const [move] = textsOf({
      author: { whyNoStageNotification: "cannot_open" },
    });
    expect(move).toBe(
      "Ada can’t open this request, so they won’t hear about a new stage."
    );
  });

  it("keeps the count when only the person who asked cannot be reached", () => {
    const [, email] = textsOf({
      author: { whyNoReleaseEmail: "turned_off" },
      followers: 1,
    });
    expect(email).toBe(
      "1 person who voted or follows it gets an email when a release ships it. Ada turned off emails about releases."
    );
  });

  it("says that a private workspace emails nobody outside", () => {
    const [, email] = textsOf({
      author: { whyNoReleaseEmail: "cannot_open" },
      followers: 0,
    });
    expect(email).toBe(
      "Nobody by email yet. Ada can’t open your private workspace."
    );
  });

  it("does not say nobody when it could not count everyone", () => {
    const [, email] = textsOf({
      author: { whyNoReleaseEmail: "turned_off" },
      followers: 0,
      isPartial: true,
    });
    expect(email).toBe(
      "We couldn’t count everyone who gets an email when a release ships it."
    );
  });

  it("does not promise an email the plan does not send", () => {
    const [, email] = textsOf({
      author: { whyNoReleaseEmail: "plan" },
      releaseEmails: false,
    });
    expect(email).toBe(
      "With Pro, Ada and 11 people who voted or follow it get an email when a release ships it."
    );
  });

  it("names the changelog readers apart", () => {
    const [, , changelog] = textsOf({ changelogSubscribers: 1204 });
    expect(changelog).toBe(
      "1,204 changelog subscribers get the email of the release that ships it."
    );
  });

  it("knows that a private request reaches nobody", () => {
    const [, email] = textsOf({ author: { whyNoReleaseEmail: "team_only" } });
    expect(email).toBe("Nobody by email. Only your team sees this request.");
  });

  it("only speaks of the stage once it shipped", () => {
    const lines = hearsLines({
      name: "Ada",
      reach: reach(),
      release: {
        _id: toId("releases", "r1"),
        publishedAt: 1,
        title: "October",
        version: "2.4",
      },
    });
    expect(lines).toHaveLength(1);
  });
});
