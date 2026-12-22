import { unstable_doesMiddlewareMatch as doesMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";
import { config, proxy } from "../proxy";

const rewrittenPath = (host: string, path: string) => {
  const response = proxy(
    new NextRequest(`https://${host}${path}`, { headers: { host } })
  );
  const target = response.headers.get("x-middleware-rewrite");
  return target ? new URL(target).pathname : null;
};

describe("pages of a portal on its own address", () => {
  it.each([
    "/",
    "/changelog",
    "/roadmap",
    "/roadmap/milestones",
    "/shipped/abc",
    "/status",
    "/support/new",
  ])("routes %s by host name", (path) => {
    expect(doesMatch({ config, url: path })).toBe(true);
    expect(rewrittenPath(`acme.${ROOT_DOMAIN}`, path)).toBe(
      path === "/" ? "/acme" : `/acme${path}`
    );
    expect(rewrittenPath("feedback.acme.test", path)).toBe(
      path === "/" ? "/custom-domain" : `/custom-domain${path}`
    );
  });
});

describe("files and endpoints every address shares", () => {
  it.each([
    "/_next/static/chunks/main.js",
    "/api/auth/get-session",
    "/ingest/e",
    "/logos/github.svg",
    "/r/registry.json",
    "/robots.txt",
    "/sw.js",
    "/widget/reflet-feedback.v1.js",
  ])("leaves %s alone", (path) => {
    expect(doesMatch({ config, url: path })).toBe(false);
  });
});
