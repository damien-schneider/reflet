import { expect, it } from "vitest";
import { domainOf, subdomainPath } from "@/features/portal/lib/custom-domain";

it("takes the address the proxy passed on over the server’s own", () => {
  const headers = new Headers({
    host: "localhost:3000",
    "x-custom-domain": "Feedback.acme.com",
  });
  expect(domainOf(headers)).toBe("feedback.acme.com");
});

it("reads the host where nothing was passed on", () => {
  expect(domainOf(new Headers({ host: "feedback.acme.com:3000" }))).toBe(
    "feedback.acme.com"
  );
  expect(domainOf(new Headers())).toBe("");
});

it("puts the workspace in front of a subdomain’s pages once", () => {
  expect(subdomainPath("acme", "/")).toBe("/acme/");
  expect(subdomainPath("acme", "/roadmap")).toBe("/acme/roadmap");
  expect(subdomainPath("acme", "/acme/roadmap")).toBe("/acme/roadmap");
  expect(subdomainPath("acme", "/acme")).toBe("/acme");
  expect(subdomainPath("acme", "/acmes")).toBe("/acme/acmes");
});
