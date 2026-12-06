import { afterEach, describe, expect, test, vi } from "vitest";
import { orgPublicBaseUrl } from "../publicUrl";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("orgPublicBaseUrl", () => {
  test("links to the verified custom domain", () => {
    vi.stubEnv("SITE_URL", "https://www.reflet.app");

    expect(
      orgPublicBaseUrl({
        customDomain: "status.acme.com",
        customDomainStatus: "active",
        slug: "acme",
      })
    ).toBe("https://status.acme.com");
  });

  test("links to the Reflet path until the custom domain is verified", () => {
    vi.stubEnv("SITE_URL", "https://www.reflet.app");

    expect(
      orgPublicBaseUrl({
        customDomain: "status.acme.com",
        customDomainStatus: "pending_verification",
        slug: "acme",
      })
    ).toBe("https://www.reflet.app/acme");
  });
});
