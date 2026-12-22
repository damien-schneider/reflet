import type { RequestReach } from "@/features/feedback/request/answer/reach/use-reach";

/** Ada hears everything, and eleven people follow the request. */
export const reach = (change: Partial<RequestReach> = {}): RequestReach => ({
  author: {
    name: "Ada Okafor",
    whyNoReleaseEmail: null,
    whyNoStageNotification: null,
  },
  changelogSubscribers: 0,
  followers: 11,
  isPartial: false,
  releaseEmails: true,
  unreachable: { noVerifiedEmail: 0, turnedOff: 0 },
  ...change,
});
