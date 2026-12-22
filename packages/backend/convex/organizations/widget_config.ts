import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { widgetPosition } from "../shared/validators";
import { widgetLauncher, widgetPosters } from "./tableFields";

/** What the feedback widget does on a customer's site. Every field has a value, set or not. */
export const widgetConfigValidator = v.object({
  allowScreenshots: v.boolean(),
  enabled: v.boolean(),
  // Null means the widget's own word for "Feedback", in the visitor's language.
  label: v.union(v.string(), v.null()),
  launcher: widgetLauncher,
  position: widgetPosition,
  showReleaseNotes: v.boolean(),
  showRoadmap: v.boolean(),
  whoCanPost: widgetPosters,
});

export type WidgetConfig = Infer<typeof widgetConfigValidator>;

/** What widgets did before they could be configured from the dashboard. */
const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  allowScreenshots: true,
  enabled: true,
  label: null,
  launcher: "icon_text",
  position: "bottom-right",
  showReleaseNotes: true,
  showRoadmap: true,
  whoCanPost: "everyone",
};

export const getWidgetConfig = (
  org: Pick<Doc<"organizations">, "feedbackWidgetSettings">
): WidgetConfig => ({
  ...DEFAULT_WIDGET_CONFIG,
  ...org.feedbackWidgetSettings,
});
