import type { Moment } from "@/features/homepage/components/hero/crowd/crowd-choreography";

/** Every word of the example. Invented people, so nothing here is a claim. */
export const EXAMPLE = {
  asker: "Maya",
  question: "Can I get this report every Monday?",
  release: "Weekly reports by email",
  releaseNote:
    "Every Monday at 9, the numbers you asked for land in your inbox.",
  request: "Weekly report by email, every Monday",
  source: "Maya, Northwind · just now",
  survey: "How useful are the weekly reports?",
} as const;

export const PLAY_MOMENTS: readonly {
  caption: string;
  label: string;
  moment: Moment;
}[] = [
  { caption: "Someone asks.", label: "Ask", moment: "ask" },
  { caption: "Others agree.", label: "Vote", moment: "vote" },
  { caption: "You ship it.", label: "Ship", moment: "ship" },
  {
    caption: "You find out if it helped.",
    label: "Survey",
    moment: "survey",
  },
];
