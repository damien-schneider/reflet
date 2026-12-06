import type { HttpRouter } from "convex/server";
import { internal } from "../_generated/api";
import { httpAction } from "../_generated/server";

export const CHANGELOG_ONE_CLICK_UNSUBSCRIBE_PATH = "/changelog-unsubscribe";

/** RFC 8058 one-click target: mail clients POST here from their own "Unsubscribe" button. */
export const registerChangelogRoutes = (http: HttpRouter): void => {
  http.route({
    handler: httpAction(async (ctx, request) => {
      const token = new URL(request.url).searchParams.get("token");
      if (!token) {
        return new Response("Missing token", { status: 400 });
      }
      const unsubscribed = await ctx.runMutation(
        internal.changelog.subscriptions.unsubscribeOneClick,
        { token }
      );
      return new Response(null, { status: unsubscribed ? 200 : 404 });
    }),
    method: "POST",
    path: CHANGELOG_ONE_CLICK_UNSUBSCRIBE_PATH,
  });
};
