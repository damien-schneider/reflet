import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";
import { CookiePreferences } from "@/components/cookie-preferences";
import { CONSENT_KEY, hasAnalyticsConsent } from "@/lib/cookie-consent";
import { browserStorage } from "@/lib/safe-storage";
import { visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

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
  visit("/");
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

  it.each(["Decline", "Allow"])(
    "takes %s for an answer in a browser that blocks storage",
    async (answer) => {
      const blocked = vi
        .spyOn(window, "localStorage", "get")
        .mockImplementation(() => {
          throw new DOMException("Access is denied.", "SecurityError");
        });
      render(<CookieConsentBanner />);
      await userEvent.click(screen.getByRole("button", { name: answer }));
      expect(banner()).toBeNull();
      blocked.mockRestore();
      browserStorage.removeItem(CONSENT_KEY);
    }
  );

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
    visit("/dashboard/acme/inbox");
    render(<CookieConsentBanner />);
    scrollTo(2000);
    expect(banner()).toBeNull();
  });

  it("stands right of the rail in the dashboard", () => {
    visit("/dashboard/acme");
    render(<CookieConsentBanner />);
    expect(banner()).toHaveClass("md:left-18");
  });

  it("stays out of the preview of another page", () => {
    vi.stubGlobal("top", {});
    render(<CookieConsentBanner />);
    expect(banner()).toBeNull();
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
