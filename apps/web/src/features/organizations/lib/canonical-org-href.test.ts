import { describe, expect, it } from "vitest";
import { ROOT_DOMAIN } from "@/features/project/lib/root-domain";
import { canonicalOrgHref } from "./canonical-org-href";

const slugs = { current: "acme-labs", requested: "acme" };

const at = (hostname: string, pathname: string, port = "") => ({
  hash: "#comments",
  hostname,
  pathname,
  port,
  search: "?sort=top",
});

describe("canonicalOrgHref", () => {
  it("keeps the page, query and hash when the slug is a path prefix", () => {
    expect(canonicalOrgHref(at("localhost", "/acme/roadmap"), slugs)).toBe(
      "/acme-labs/roadmap?sort=top#comments"
    );
  });

  it("moves a subdomain link to the new subdomain", () => {
    expect(
      canonicalOrgHref(at(`acme.${ROOT_DOMAIN}`, "/roadmap", "3000"), slugs)
    ).toBe(`//acme-labs.${ROOT_DOMAIN}:3000/roadmap?sort=top#comments`);
  });

  it("does not rewrite a path that only starts with the same letters", () => {
    expect(canonicalOrgHref(at("localhost", "/acmecorp/roadmap"), slugs)).toBe(
      null
    );
  });

  it("leaves the current slug alone", () => {
    expect(
      canonicalOrgHref(at("localhost", "/acme-labs"), {
        current: "acme-labs",
        requested: "acme-labs",
      })
    ).toBe(null);
  });
});
