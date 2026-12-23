import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { readAuthTrip } from "@/features/auth/lib/auth-trip";
import {
  CUSTOM_DOMAIN_HEADER,
  subdomainPath,
} from "@/features/portal/lib/custom-domain";
import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";
import { agentOverviewResponse } from "@/lib/agents/overview-response";

/** Nothing left to do there for somebody who is signed in. */
const SIGNED_OUT_PAGES = new Set([
  "/auth/check-email",
  "/auth/sign-in",
  "/auth/sign-up",
  "/auth/verify-email",
]);

/** Where somebody signed in goes instead of the page they opened, if elsewhere. */
function signedInDestination({
  pathname,
  searchParams,
}: URL): string | undefined {
  if (pathname === "/") {
    return "/dashboard";
  }
  if (SIGNED_OUT_PAGES.has(pathname)) {
    const { redirectTo } = readAuthTrip(Object.fromEntries(searchParams));
    return redirectTo ?? "/dashboard";
  }
  return undefined;
}

export function proxy(request: NextRequest) {
  const hostname = request.headers.get("host") ?? "";
  const { pathname } = request.nextUrl;

  const [host = ""] = hostname.split(":");

  const isMainApp =
    host === `www.${ROOT_DOMAIN}` ||
    host === ROOT_DOMAIN ||
    host === "localhost" ||
    host === "127.0.0.1";

  if (!isMainApp && host.endsWith(`.${ROOT_DOMAIN}`)) {
    const slug = host.replace(`.${ROOT_DOMAIN}`, "");

    if (!slug.includes(".")) {
      const url = request.nextUrl.clone();
      url.pathname = subdomainPath(slug, pathname);
      return NextResponse.rewrite(url);
    }
  }

  if (!(isMainApp || host.endsWith(`.${ROOT_DOMAIN}`))) {
    const url = request.nextUrl.clone();
    url.pathname = `/custom-domain${pathname}`;
    // A server that is not Vercel rewrites to itself as "localhost", so the
    // page cannot read the visitor's address from the host.
    const headers = new Headers(request.headers);
    headers.set(CUSTOM_DOMAIN_HEADER, host);
    const response = NextResponse.rewrite(url, { request: { headers } });
    response.headers.set(CUSTOM_DOMAIN_HEADER, host);
    return response;
  }

  const destination = getSessionCookie(request)
    ? signedInDestination(request.nextUrl)
    : undefined;
  if (destination) {
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return agentOverviewResponse(request) ?? NextResponse.next();
}

export const config = {
  matcher: [
    // Folders end with a slash, so that "r/" does not swallow "/roadmap".
    "/((?!(?:api|_next|static|ingest|downloads|logos|r|widget)/|(?:favicon\\.ico|sw\\.js|robots\\.txt|llms\\.txt|indexnow-key\\.txt)$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
