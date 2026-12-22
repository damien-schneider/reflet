import type { HttpRouter } from "convex/server";
import { internal } from "../../_generated/api";
import type { ApiEndpoint } from "../endpoint";
import { registerEndpoints } from "../endpoint";
import { errorResponse, jsonResponse } from "../helpers";
import { publicApiRoute } from "./route";

const WIDGET_ENDPOINTS: ApiEndpoint[] = [
  // GET /api/v1/widget/config - What the feedback widget shows and accepts
  {
    handler: publicApiRoute(async ({ auth, ctx }) => {
      const config = await ctx.runQuery(
        internal.organizations.widget_settings.getForPublicKey,
        { organizationId: auth.organizationId }
      );
      return config
        ? jsonResponse(config)
        : errorResponse("Organization not found", 404);
    }),
    method: "GET",
    path: "/api/v1/widget/config",
  },
];

export function registerWidgetRoutes(http: HttpRouter): void {
  registerEndpoints(http, WIDGET_ENDPOINTS);
}
