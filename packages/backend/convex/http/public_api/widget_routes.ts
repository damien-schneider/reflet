import type { httpRouter } from "convex/server";
import { internal } from "../../_generated/api";
import { errorResponse, jsonResponse } from "../helpers";
import { publicApiRoute } from "./route";

type Router = ReturnType<typeof httpRouter>;

export function registerWidgetRoutes(http: Router): void {
  // GET /api/v1/widget/config - What the feedback widget shows and accepts
  http.route({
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
  });
}
