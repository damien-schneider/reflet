import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "../proxy";

const landsOn = (path: string, cookie = "better-auth.session_token=x") => {
  const response = proxy(
    new NextRequest(`https://www.reflet.app${path}`, {
      headers: { cookie, host: "www.reflet.app" },
    })
  );
  return response.headers
    .get("location")
    ?.replace("https://www.reflet.app", "");
};

describe("a page for visitors, opened by somebody signed in", () => {
  it("goes on to the page they came for", () => {
    const trip = "email=ada%40acme.com&redirect=%2Facme%2Froadmap%3Fview%3Dall";
    expect(landsOn(`/auth/verify-email?${trip}`)).toBe(
      "/acme/roadmap?view=all"
    );
    expect(landsOn(`/auth/sign-in?${trip}`)).toBe("/acme/roadmap?view=all");
  });

  it.each([
    "/",
    "/auth/sign-in",
    "/auth/sign-up",
    "/auth/check-email?email=ada%40acme.com",
    "/auth/verify-email?redirect=https%3A%2F%2Fevil.test",
  ])("goes from %s to the dashboard when no page is known", (path) => {
    expect(landsOn(path)).toBe("/dashboard");
  });

  it.each([
    "/auth/forgot-password",
    "/auth/reset-password?token=abc",
    "/auth/reset-password?error=INVALID_TOKEN",
    "/pricing",
  ])("leaves %s alone", (path) => {
    expect(landsOn(path)).toBeUndefined();
  });
});

it("shows visitors the page they opened", () => {
  expect(
    landsOn("/auth/sign-in?redirect=%2Facme", "theme=dark")
  ).toBeUndefined();
});
