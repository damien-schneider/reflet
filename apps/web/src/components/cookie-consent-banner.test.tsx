import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { CookiePreferences } from "@/components/cookie-preferences";
import { CONSENT_KEY, hasAnalyticsConsent } from "@/lib/cookie-consent";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

afterEach(() => {
  localStorage.clear();
});

describe("Cookie consent", () => {
  it("hides the banner and keeps analytics off when the visitor declines", async () => {
    render(<CookieConsentBanner />);

    await userEvent.click(screen.getByRole("button", { name: "Decline" }));

    expect(
      screen.queryByRole("region", { name: "Cookie consent" })
    ).not.toBeInTheDocument();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("does not ask again once the visitor has chosen", () => {
    localStorage.setItem(CONSENT_KEY, "rejected");

    render(<CookieConsentBanner />);

    expect(
      screen.queryByRole("region", { name: "Cookie consent" })
    ).not.toBeInTheDocument();
  });

  it("shows the stored choice on the cookie policy so it can be withdrawn", () => {
    localStorage.setItem(CONSENT_KEY, "accepted");

    render(<CookiePreferences />);

    expect(
      screen.getByRole("switch", { name: "Analytics cookies (PostHog)" })
    ).toBeChecked();
  });
});
