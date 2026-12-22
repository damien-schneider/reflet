import { atom } from "jotai";
import type { RefletFeedbackProps } from "reflet-sdk/feedback";

export type FeedbackTrigger = Parameters<
  NonNullable<RefletFeedbackProps["renderTrigger"]>
>[0];

/** Opens Reflet's feedback widget. Its ref is where focus goes back to. */
export const feedbackTriggerAtom = atom<FeedbackTrigger | null>(null);
