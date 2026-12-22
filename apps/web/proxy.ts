import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  CUSTOM_DOMAIN_HEADER,
  subdomainPath,
} from "@/features/portal/lib/custom-domain";
import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";
import { agentOverviewResponse } from "@/lib/agents/overview-response";

const AUTH_PAGES = [
  "/auth/forgot-password",
  "/auth/check-email",
  "/auth/sign-in",
  "/auth/sign-up",
];

const TOKEN_BASED_AUTH_PAGES = ["/auth/verify-email", "/auth/reset-password"];

export function proxy(request: NextRequest) {
  const hostname = request.headers.get("host") ?? "";
  const { pathname, searchParams } = request.nextUrl;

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

  const sessionCookie = getSessionCookie(request);
  const isAuthenticated = Boolean(sessionCookie);

  if (isAuthenticated) {
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if (TOKEN_BASED_AUTH_PAGES.some((page) => pathname.startsWith(page))) {
      if (!searchParams.has("token")) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
      return NextResponse.next();
    }

    if (AUTH_PAGES.some((page) => pathname.startsWith(page))) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return agentOverviewResponse(request) ?? NextResponse.next();
}

export const config = {
  matcher: [
    // Folders end with a slash, so that "r/" does not swallow "/roadmap".
    "/((?!(?:api|_next|static|ingest|downloads|logos|r|widget)/|(?:favicon\\.ico|sw\\.js|robots\\.txt|llms\\.txt|indexnow-key\\.txt)$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
