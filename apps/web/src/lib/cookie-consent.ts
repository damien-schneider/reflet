import { browserStorage } from "@/lib/safe-storage";

export const CONSENT_KEY = "cookie-consent";

const CONSENT_CHANGE_EVENT = "reflet:cookie-consent-change";

export type ConsentValue = "accepted" | "rejected";

export function getCookieConsent(): ConsentValue | null {
  const value = browserStorage.getItem(CONSENT_KEY);
  if (value === "accepted" || value === "rejected") {
    return value;
  }
  return null;
}

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent() === "accepted";
}

export function subscribeToCookieConsent(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
  };
}

/**
 * PostHog starts once per page load (instrumentation-client.ts), so turning
 * analytics on or off only takes effect after a reload. In a browser that keeps
 * nothing a reload would ask again, and analytics stay off.
 */
export function setCookieConsent(value: ConsentValue): void {
  const analyticsWereAllowed = hasAnalyticsConsent();
  const isKept = browserStorage.setItem(CONSENT_KEY, value);
  if (isKept && analyticsWereAllowed !== (value === "accepted")) {
    window.location.reload();
    return;
  }
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}
