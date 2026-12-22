import type { HttpRouter } from "convex/server";
import { registerFeedbackReadRoutes } from "./public_api/feedback_read";
import { registerFeedbackWriteRoutes } from "./public_api/feedback_write";
import { registerSurveyRoutes } from "./public_api/survey_routes";
import { registerWidgetRoutes } from "./public_api/widget_routes";

export function registerPublicApiRoutes(http: HttpRouter): void {
  registerFeedbackReadRoutes(http);
  registerFeedbackWriteRoutes(http);
  registerSurveyRoutes(http);
  registerWidgetRoutes(http);
}
