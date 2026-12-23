import { NextResponse } from "next/server";
import type { ConnectProblem } from "@/features/github/lib/connect-problem";
import { CONNECT_PROBLEM_PARAM } from "@/features/github/lib/connect-problem";

interface Return {
  /** Null when the visit is too old to know its workspace. */
  orgSlug: string | null;
  problem?: ConnectProblem;
  requestUrl: string;
}

/** Back to the page the visitor left for GitHub, which says how it went. */
export function backToGithubPage({
  orgSlug,
  problem,
  requestUrl,
}: Return): NextResponse {
  const page = new URL(
    orgSlug
      ? `/dashboard/${encodeURIComponent(orgSlug)}/project/github`
      : "/dashboard",
    requestUrl
  );
  if (problem) {
    page.searchParams.set(CONNECT_PROBLEM_PARAM, problem);
  }
  return NextResponse.redirect(page);
}
