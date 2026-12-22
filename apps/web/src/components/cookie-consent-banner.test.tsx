import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { CookiePreferences } from "@/components/cookie-preferences";
import { CONSENT_KEY, hasAnalyticsConsent } from "@/lib/cookie-consent";

const page = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => page.pathname }));

const banner = () => screen.queryByRole("region", { name: "Cookie consent" });

const setScreen = (width: number) => {
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", 800);
};

const scrollTo = (top: number) =>
  act(() => {
    vi.stubGlobal("scrollY", top);
    window.dispatchEvent(new Event("scroll"));
  });

beforeEach(() => {
  page.pathname = "/";
  setScreen(1440);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      addEventListener: vi.fn(),
      matches: false,
      removeEventListener: vi.fn(),
    }))
  );
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("CookieConsentBanner", () => {
  it("asks at once where there is room for it", () => {
    render(<CookieConsentBanner />);
    expect(banner()).toBeVisible();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("gives both answers the same weight", () => {
    render(<CookieConsentBanner />);
    const [decline, allow] = screen.getAllByRole("button");
    expect(decline).toHaveAccessibleName("Decline");
    expect(allow).toHaveAccessibleName("Allow");
    expect(decline?.dataset.variant).toBe(allow?.dataset.variant);
    expect(decline?.className).toBe(allow?.className);
  });

  it("goes away and keeps analytics off when the visitor declines", async () => {
    render(<CookieConsentBanner />);
    await userEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(banner()).toBeNull();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("does not ask again once the visitor has chosen", () => {
    localStorage.setItem(CONSENT_KEY, "rejected");
    render(<CookieConsentBanner />);
    expect(banner()).toBeNull();
  });

  it("waits on a phone until half a screen was read", () => {
    setScreen(390);
    render(<CookieConsentBanner />);
    expect(banner()).toBeNull();
    scrollTo(399);
    expect(banner()).toBeNull();
    scrollTo(400);
    expect(banner()).toBeVisible();
  });

  it("never covers the dashboard of a phone", () => {
    setScreen(390);
    page.pathname = "/dashboard/acme/inbox";
    render(<CookieConsentBanner />);
    scrollTo(2000);
    expect(banner()).toBeNull();
  });

  it("stands right of the rail in the dashboard", () => {
    page.pathname = "/dashboard/acme";
    render(<CookieConsentBanner />);
    expect(banner()).toHaveClass("md:left-18");
  });

  it("stays out of the preview of another page", () => {
    vi.stubGlobal("top", {});
    vi.spyOn(window, "self", "get").mockReturnValue({
      ...window,
    } as unknown as typeof globalThis & Window);
    render(<CookieConsentBanner />);
    expect(banner()).toBeNull();
    vi.restoreAllMocks();
  });
});

describe("CookiePreferences", () => {
  it("shows the stored choice so it can be withdrawn", () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    render(<CookiePreferences />);
    expect(
      screen.getByRole("switch", { name: "Analytics cookies (PostHog)" })
    ).toBeChecked();
  });
});
