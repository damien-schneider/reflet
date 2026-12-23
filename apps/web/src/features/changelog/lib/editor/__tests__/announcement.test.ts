import { describe, expect, it } from "vitest";
import type { Audience } from "@/features/changelog/lib/editor/announcement";
import {
  emailCount,
  reachSentence,
  requestersConsequence,
  stageConsequence,
  subscribersConsequence,
  subscribersOnly,
  usualAnnouncement,
} from "@/features/changelog/lib/editor/announcement";
import { toId } from "@/lib/convex-helpers";

const audience = (fields: Partial<Audience> = {}): Audience => ({
  byReason: { author: 1, follower: 0, voter: 28 },
  inBoth: 12,
  isPartial: false,
  linkedRequestCount: 2,
  notifiedAt: null,
  requesters: 29,
  requestersBlockedBy: null,
  subscribers: 218,
  subscribersBlockedBy: null,
  total: 235,
  unreachable: { noVerifiedEmail: 0, turnedOff: 0 },
  ...fields,
});

const bothOn = {
  emailSubscribers: true,
  moveRequestsTo: null,
  notifyVoters: true,
  pushToGithub: false,
};

const shipped = {
  _id: toId("organizationStatuses", "stage_1"),
  name: "Shipped",
  semanticStatus: "completed" as const,
};

describe("the switches of a release", () => {
  it("names how many people each email reaches", () => {
    expect(subscribersConsequence(audience(), true)).toEqual({
      sub: "Includes 12 of the people who asked",
      title: "Email 218 changelog subscribers",
    });
    expect(requestersConsequence(audience(), true).title).toBe(
      "Tell the 29 people who asked"
    );
    expect(requestersConsequence(audience({ requesters: 1 }), true).title).toBe(
      "Tell the one person who asked"
    );
  });

  it("never sounds exact when the count is not", () => {
    expect(
      subscribersConsequence(
        audience({ isPartial: true, subscribers: 3000 }),
        true
      ).title
    ).toBe("Email 3,000+ changelog subscribers");
  });

  it("offers Pro where the plan is in the way", () => {
    expect(
      subscribersConsequence(audience({ subscribersBlockedBy: "plan" }), true)
        .blockedBy
    ).toBe("plan");
  });

  it("says who cannot be reached", () => {
    const { sub } = requestersConsequence(
      audience({ unreachable: { noVerifiedEmail: 3, turnedOff: 1 } }),
      true
    );
    expect(sub).toContain("3 more left no verified address.");
    expect(sub).toContain("1 turned these emails off.");
  });

  it("promises emails to nobody outside a private workspace", () => {
    const alone = audience({
      requesters: 0,
      requestersBlockedBy: "nobody_reachable",
      subscribers: 0,
      subscribersBlockedBy: "no_subscribers",
    });
    expect(subscribersConsequence(alone, false).sub).toBe(
      "Nobody on your team subscribed yet, and your workspace is private."
    );
    expect(subscribersConsequence(audience(), false).sub).toBe(
      "Only your team, because your workspace is private"
    );
    expect(requestersConsequence(alone, false).sub).toBe(
      "Nobody on your team asked, and your workspace is private."
    );
    expect(requestersConsequence(audience(), false).sub).toBe(
      "Only your team gets an email, because your workspace is private."
    );
  });

  it("says that nobody is told only when everybody was counted", () => {
    const uncounted = audience({
      isPartial: true,
      requesters: 0,
      subscribers: 0,
      total: 0,
    });
    for (const isPublic of [true, false]) {
      const { blockedBy, sub } = subscribersConsequence(uncounted, isPublic);
      expect(blockedBy).toBeUndefined();
      expect(sub).not.toContain("Nobody");
    }
    expect(reachSentence(uncounted, bothOn)).toBe(
      "We couldn’t count everyone who gets an email. You have a minute to take it back."
    );
    expect(
      reachSentence(uncounted, {
        ...bothOn,
        emailSubscribers: false,
        notifyVoters: false,
      })
    ).toBe("Nobody gets an email.");
  });

  it("does not promise the same emails twice", () => {
    const { blockedBy, sub } = requestersConsequence(
      audience({ notifiedAt: 1, requestersBlockedBy: "already_sent" }),
      true
    );
    expect(blockedBy).toBe("nothing_to_do");
    expect(sub).toContain("They only leave once.");
  });

  it("names the requests it moves", () => {
    expect(stageConsequence(2, shipped).title).toBe(
      "Mark both requests as Shipped"
    );
    expect(stageConsequence(0, shipped).blockedBy).toBe("nothing_to_do");
  });

  it("starts with everything on and the last stage", () => {
    expect(
      usualAnnouncement({ pushToGithub: true, stages: [shipped] })
    ).toEqual({
      emailSubscribers: true,
      moveRequestsTo: shipped._id,
      notifyVoters: true,
      pushToGithub: true,
    });
  });
});

describe("who hears about it", () => {
  it("counts somebody in both lists once", () => {
    expect(emailCount(audience(), bothOn)).toBe(235);
    expect(emailCount(audience(), { ...bothOn, emailSubscribers: false })).toBe(
      29
    );
    expect(emailCount(audience(), { ...bothOn, notifyVoters: false })).toBe(
      218
    );
  });

  it("leaves out emails that cannot go", () => {
    expect(emailCount(audience({ subscribersBlockedBy: "plan" }), bothOn)).toBe(
      29
    );
  });

  it("says so when nobody gets an email", () => {
    const off = { ...bothOn, emailSubscribers: false, notifyVoters: false };
    expect(reachSentence(audience(), off)).toBe("Nobody gets an email.");
    expect(reachSentence(audience(), bothOn)).toBe(
      "235 people get an email. You have a minute to take it back."
    );
  });

  it("only knows the subscribers of a release that is not saved yet", () => {
    const count = { emailsEnabled: true, isPartial: false, subscriberCount: 0 };
    expect(subscribersOnly(count).subscribersBlockedBy).toBe("no_subscribers");
    expect(
      subscribersOnly({ ...count, isPartial: true }).subscribersBlockedBy
    ).toBeNull();
    expect(
      subscribersOnly({ ...count, emailsEnabled: false, subscriberCount: 4 })
        .subscribersBlockedBy
    ).toBe("plan");
  });
});
