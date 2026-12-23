import type { HttpRouter } from "convex/server";
import { api, internal } from "../../_generated/api";
import type { ActionCtx } from "../../_generated/server";
import { httpAction } from "../../_generated/server";

const CHANGELOG_PATH = "/changelog-unsubscribe";
const STATUS_PATH = "/status-unsubscribe";

const oneClickUrl = (path: string, token: string): string =>
  `${process.env.CONVEX_SITE_URL ?? ""}${path}?token=${token}`;

export const changelogOneClickUrl = (token: string): string =>
  oneClickUrl(CHANGELOG_PATH, token);

export const statusOneClickUrl = (token: string): string =>
  oneClickUrl(STATUS_PATH, token);

/** RFC 8058: mail clients POST here from their own "Unsubscribe" button. */
const registerOneClick = (
  http: HttpRouter,
  path: string,
  unsubscribe: (ctx: ActionCtx, token: string) => Promise<boolean>
): void => {
  http.route({
    handler: httpAction(async (ctx, request) => {
      const token = new URL(request.url).searchParams.get("token");
      if (!token) {
        return new Response("Missing token", { status: 400 });
      }
      const isKnown = await unsubscribe(ctx, token);
      return new Response(null, { status: isKnown ? 200 : 404 });
    }),
    method: "POST",
    path,
  });
};

export const registerUnsubscribeRoutes = (http: HttpRouter): void => {
  registerOneClick(http, CHANGELOG_PATH, (ctx, token) =>
    ctx.runMutation(internal.changelog.subscriptions.unsubscribeOneClick, {
      token,
    })
  );
  registerOneClick(http, STATUS_PATH, async (ctx, token) => {
    const { success } = await ctx.runMutation(
      api.status.subscriptions.unsubscribe,
      { token }
    );
    return success;
  });
};
