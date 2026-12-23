import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

/** What one shared link leads to. Null when it leads nowhere. */
export type SurveyLink = FunctionReturnType<typeof api.surveys.link.get>;
export type LinkPage = NonNullable<SurveyLink>;
export type OpenLink = Extract<LinkPage, { availability: "open" }>;
export type ClosedLink = Extract<LinkPage, { availability: "closed" }>;
