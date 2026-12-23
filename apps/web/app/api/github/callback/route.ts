import { api } from "@reflet/backend/convex/_generated/api";
import type { NextResponse } from "next/server";
import type { ConnectProblem } from "@/features/github/lib/connect-problem";
import { fetchAuthAction } from "@/lib/auth-server";
import { toOrgId } from "@/lib/convex-helpers";
import type { GithubConnectContext } from "../connect-context";
import { clearConnectContext, readConnectContext } from "../connect-context";
import {
  exchangeCodeForUserToken,
  redirectToAppInstallation,
  requestUserAuthorization,
} from "../connect-flow";
import { backToGithubPage } from "../github-page";

function withGithubAnswer(
  context: GithubConnectContext,
  answer: URLSearchParams
): GithubConnectContext {
  return {
    ...context,
    installationId: answer.get("installation_id") ?? context.installationId,
    setupAction: answer.get("setup_action") ?? context.setupAction,
  };
}

interface ConnectRequest {
  /** Null until GitHub has said who the visitor is. */
  code: string | null;
  context: GithubConnectContext;
  requestUrl: string;
}

/** Saves the connection, or sends the visitor to the step that is missing. */
async function connect({
  code,
  context,
  requestUrl,
}: ConnectRequest): Promise<NextResponse> {
  if (code === null) {
    return await requestUserAuthorization(requestUrl, context);
  }

  const githubUserToken = await exchangeCodeForUserToken(code, requestUrl);
  const connection = await fetchAuthAction(
    api.integrations.github.actions.connectInstallation,
    {
      githubUserToken,
      installationId: context.installationId ?? undefined,
      organizationId: context.organizationId
        ? toOrgId(context.organizationId)
        : undefined,
    }
  );
  if (connection.status === "needs_installation") {
    return await redirectToAppInstallation(context);
  }

  await clearConnectContext();
  return backToGithubPage({ orgSlug: context.orgSlug, requestUrl });
}

/**
 * GitHub App installation and user authorization callback. The installation id
 * GitHub appends is spoofable, so the connection is saved only after the
 * user's own GitHub token proves access to it. Without one, the backend picks
 * among the installations that token can access, so accounts that already have
 * the app installed never need GitHub's install page.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);

  const storedContext = await readConnectContext();
  if (!storedContext) {
    return backToGithubPage({ orgSlug: null, requestUrl: request.url });
  }
  const giveUp = async (problem: ConnectProblem): Promise<NextResponse> => {
    await clearConnectContext();
    return backToGithubPage({
      orgSlug: storedContext.orgSlug,
      problem,
      requestUrl: request.url,
    });
  };

  if (searchParams.has("error")) {
    return await giveUp("refused");
  }

  const isStateForThisBrowser =
    searchParams.get("state") === storedContext.nonce;
  const context = isStateForThisBrowser
    ? withGithubAnswer(storedContext, searchParams)
    : storedContext;

  if (context.setupAction === "request") {
    return await giveUp("needs_owner");
  }

  try {
    return await connect({
      code: isStateForThisBrowser ? searchParams.get("code") : null,
      context,
      requestUrl: request.url,
    });
  } catch (error) {
    console.error("GitHub callback error:", error);
    return await giveUp("failed");
  }
}
