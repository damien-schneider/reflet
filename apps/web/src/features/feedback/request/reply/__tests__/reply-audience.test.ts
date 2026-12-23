import { describe, expect, it } from "vitest";
import { replyAudience } from "@/features/feedback/request/reply/reply-audience";
import { visitor } from "@/features/feedback/testing/people";
import { reach } from "@/features/feedback/testing/reach";
import { detail } from "@/features/feedback/testing/requests";

const onPortal = (known = reach()) => ({ isPublic: true, reach: known });
const PRIVATE = { isPublic: false, reach: reach() };

describe("the line under the reply field", () => {
  it("names who is told", () => {
    expect(replyAudience(detail(), onPortal())).toEqual({
      channel: "public",
      text: "Ada gets a notification.",
    });
  });

  it("does not promise anything to somebody without an account", () => {
    const silent = reach({
      author: {
        name: null,
        whyNoReleaseEmail: "nobody",
        whyNoStageNotification: "no_account",
      },
    });
    expect(
      replyAudience(detail({ author: visitor() }), onPortal(silent))?.text
    ).toBe("Whoever asked has no account here, so they won’t be notified.");
  });

  it("does not promise anything while the portal is not public", () => {
    const { author } = reach();
    const silent = reach({
      author: { ...author, whyNoStageNotification: "cannot_open" },
    });
    expect(replyAudience(detail(), { isPublic: false, reach: silent })).toEqual(
      {
        channel: "team",
        text: "Ada can’t open this request, so they won’t be notified.",
      }
    );
  });

  it.each(["pending", "internal"] as const)(
    "never says that a reply goes public there, also while it is %s",
    (publication) => {
      expect(replyAudience(detail({ publication }), PRIVATE)).toEqual({
        channel: "team",
        text: "Only your team sees this request.",
      });
    }
  );

  it("says when it goes public while nobody outside can read it", () => {
    expect(
      replyAudience(detail({ publication: "pending" }), onPortal())
    ).toEqual({
      channel: "team",
      text: "Goes public once this request is approved.",
    });
    expect(
      replyAudience(detail({ publication: "internal" }), onPortal())
    ).toEqual({
      channel: "team",
      text: "Goes public if this request is shown to everyone.",
    });
  });

  it("says nothing while it is not known", () => {
    expect(
      replyAudience(detail(), { isPublic: true, reach: undefined })
    ).toBeUndefined();
  });
});
