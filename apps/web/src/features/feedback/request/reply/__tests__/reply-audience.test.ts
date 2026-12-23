import { describe, expect, it } from "vitest";
import { replyAudience } from "@/features/feedback/request/reply/reply-audience";
import { visitor } from "@/features/feedback/testing/people";
import { reach } from "@/features/feedback/testing/reach";
import { detail } from "@/features/feedback/testing/requests";

describe("the line under the reply field", () => {
  it("names who is told", () => {
    expect(replyAudience(detail(), reach())).toEqual({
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
    expect(replyAudience(detail({ author: visitor() }), silent)?.text).toBe(
      "Whoever asked has no account here, so they won’t be notified."
    );
  });

  it("does not promise anything while the portal is not public", () => {
    const { author } = reach();
    const silent = reach({
      author: { ...author, whyNoStageNotification: "cannot_open" },
    });
    expect(replyAudience(detail(), silent)?.text).toBe(
      "Ada can’t open this request, so they won’t be notified."
    );
  });

  it("says when it goes public while nobody outside can read it", () => {
    expect(replyAudience(detail({ publication: "pending" }), reach())).toEqual({
      channel: "team",
      text: "Goes public once this request is approved.",
    });
    expect(replyAudience(detail({ publication: "internal" }), reach())).toEqual(
      {
        channel: "team",
        text: "Goes public if this request is shown to everyone.",
      }
    );
  });

  it("says nothing while it is not known", () => {
    expect(replyAudience(detail(), undefined)).toBeUndefined();
  });
});
