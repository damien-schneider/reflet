import { registerRoutes as registerStripeRoutes } from "@convex-dev/stripe";
import { httpRouter } from "convex/server";
import type Stripe from "stripe";
import { components, internal } from "./_generated/api";
import { type ActionCtx, httpAction } from "./_generated/server";
import { authComponent, createAuth } from "./auth/auth";
import { cancellationFromStripeSubscription } from "./billing/cancellations";
import { registerChangelogRoutes } from "./changelog/http_routes";
import { generateRssFeed } from "./changelog/rss";
import { resend } from "./email/send";
import { registerAdminAgentRoutes } from "./http/admin_agent";
import { registerAdminContentRoutes } from "./http/admin_content";
import { registerAdminFeedbackRoutes } from "./http/admin_feedback";
import { registerAdminManagementRoutes } from "./http/admin_management";
import { registerAdminSurveyRoutes } from "./http/admin_surveys";
import { registerDevtoolsRoutes } from "./http/devtools_routes";
import { registerGithubWebhookRoutes } from "./http/github_webhook";
import { registerPublicApiRoutes } from "./http/public_api";
import { registerSessionCaptureRoutes } from "./http/sessions/capture_routes";
import { registerSessionIntentionRoutes } from "./http/sessions/intention_routes";
import { registerSessionReviewRoutes } from "./http/sessions/review_routes";
import { registerTeamAccessRoutes } from "./http/sessions/team_access_routes";
import { registerSupportEmailRoutes } from "./support/email/http_routes";

const RSS_PATH_PREFIX = "/rss/";
const TRAILING_SLASH_PATTERN = /\/+$/;

const http = httpRouter();

authComponent.registerRoutes(http, createAuth);

const syncSubscribedOrg = async (
  ctx: Pick<ActionCtx, "runMutation">,
  event:
    | Stripe.CustomerSubscriptionCreatedEvent
    | Stripe.CustomerSubscriptionDeletedEvent
    | Stripe.CustomerSubscriptionUpdatedEvent
): Promise<void> => {
  const organizationId = event.data.object.metadata.orgId;
  if (!organizationId) {
    return;
  }
  const cancellation = cancellationFromStripeSubscription(event.data.object);
  try {
    await ctx.runMutation(internal.billing.internal.syncOrgSubscription, {
      organizationId,
    });
    if (cancellation) {
      await ctx.runMutation(
        internal.billing.cancellations.recordSubscriptionCancellation,
        { ...cancellation, organizationId }
      );
    }
  } catch (error) {
    // A 500 here makes Stripe retry, then disable the endpoint for all billing events.
    console.error("[Stripe webhook] org subscription sync failed", {
      error,
      eventId: event.id,
      organizationId,
    });
  }
};

// biome-ignore lint/suspicious/noExplicitAny: @convex-dev/stripe compiled against older convex version
registerStripeRoutes(http, components.stripe as any, {
  events: {
    "customer.subscription.created": syncSubscribedOrg,
    "customer.subscription.deleted": syncSubscribedOrg,
    "customer.subscription.updated": syncSubscribedOrg,
  },
  webhookPath: "/stripe/webhook",
});

registerGithubWebhookRoutes(http);

registerPublicApiRoutes(http);
registerDevtoolsRoutes(http);
registerTeamAccessRoutes(http);
registerSessionCaptureRoutes(http);
registerSessionReviewRoutes(http);
registerSessionIntentionRoutes(http);

http.route({
  handler: httpAction(
    async (ctx, request) => await resend.handleResendEventWebhook(ctx, request)
  ),
  method: "POST",
  path: "/resend-webhook",
});

registerSupportEmailRoutes(http);
registerChangelogRoutes(http);

http.route({
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url);
    const orgSlug = decodeURIComponent(
      url.pathname.slice(RSS_PATH_PREFIX.length)
    ).replace(TRAILING_SLASH_PATTERN, "");

    if (!orgSlug) {
      return new Response("Organization slug required", { status: 400 });
    }

    const org = await ctx.runQuery(
      internal.changelog.rss.getOrganizationBySlug,
      { slug: orgSlug }
    );

    if (!org) {
      return new Response("Organization not found", { status: 404 });
    }

    if (!org.isPublic) {
      return new Response("RSS feed not available for private organizations", {
        status: 404,
      });
    }

    const releases = await ctx.runQuery(
      internal.changelog.rss.getPublishedReleases,
      { limit: 50, organizationId: org._id }
    );

    const feedUrl = `${url.origin}${RSS_PATH_PREFIX}${org.slug}`;
    const rssXml = generateRssFeed(org, releases, feedUrl);

    return new Response(rssXml, {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Content-Type": "application/rss+xml; charset=utf-8",
      },
      status: 200,
    });
  }),
  method: "GET",
  pathPrefix: RSS_PATH_PREFIX,
});

registerAdminFeedbackRoutes(http);
registerAdminAgentRoutes(http);
registerAdminContentRoutes(http);
registerAdminSurveyRoutes(http);
registerAdminManagementRoutes(http);

export default http;
