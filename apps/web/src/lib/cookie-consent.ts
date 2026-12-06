export const CONSENT_KEY = "cookie-consent";

const CONSENT_CHANGE_EVENT = "reflet:cookie-consent-change";

export type ConsentValue = "accepted" | "rejected";

export function getCookieConsent(): ConsentValue | null {
  if (typeof window === "undefined") {
    return null;
  }
  const value = localStorage.getItem(CONSENT_KEY);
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

// PostHog starts once per page load (instrumentation-client.ts), so turning
// analytics on or off only takes effect after a reload.
export function setCookieConsent(value: ConsentValue): void {
  const analyticsWereAllowed = hasAnalyticsConsent();
  localStorage.setItem(CONSENT_KEY, value);
  if (analyticsWereAllowed !== (value === "accepted")) {
    window.location.reload();
    return;
  }
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}
