import type { Person } from "@/lib/person";

export type TagDecision = "suggested" | "kept" | "refused";

export interface TagSuggestion {
  id: string;
  name: string;
  /** How sure Reflet is, in percent. */
  sureness: number;
}

export const REQUEST = {
  author: { name: "Ada Okafor" } satisfies Person,
  body: "I press Export on the March report and nothing happens. No file, no message.",
  title: "Export button does nothing on Safari",
  votes: 2,
} as const;

export const TAG_SUGGESTIONS = [
  { id: "bug", name: "Bug", sureness: 97 },
  { id: "reports", name: "Reports", sureness: 88 },
  { id: "billing", name: "Billing", sureness: 66 },
] as const satisfies readonly TagSuggestion[];

export const DUPLICATE = {
  author: { name: "Tomás Ortiz" } satisfies Person,
  similarity: 92,
  title: "Can’t download the March report",
  votes: 1,
} as const;
