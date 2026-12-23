import { NextResponse } from "next/server";
import {
  redirectToAppInstallation,
  requestUserAuthorization,
} from "../connect-flow";
import { backToGithubPage } from "../github-page";

/**
 * Starts a GitHub connection with user authorization, so an account that
 * already has the app installed connects without GitHub's install page.
 * `account=new` goes straight to the install page to add another account.
 */
export async function GET(request: Request): Promise<NextResponse> {
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return NextResponse.json(
      { error: "GitHub connection must start from Reflet" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const step = {
    installationId: null,
    organizationId: searchParams.get("organizationId"),
    orgSlug: searchParams.get("orgSlug"),
    setupAction: null,
  };

  try {
    return searchParams.get("account") === "new"
      ? await redirectToAppInstallation(step)
      : await requestUserAuthorization(request.url, step);
  } catch (error) {
    console.error("GitHub connection did not start:", error);
    return backToGithubPage({
      orgSlug: step.orgSlug,
      problem: "not_set_up",
      requestUrl: request.url,
    });
  }
}
