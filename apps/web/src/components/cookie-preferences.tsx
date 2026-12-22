"use client";

import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { useSyncExternalStore } from "react";
import {
  hasAnalyticsConsent,
  setCookieConsent,
  subscribeToCookieConsent,
} from "@/lib/cookie-consent";

const SWITCH_ID = "analytics-cookies";

// The choice lives in this browser only, so the server cannot know it.
const consentUnknownOnServer = () => null;

export function CookiePreferences() {
  const analyticsAllowed = useSyncExternalStore(
    subscribeToCookieConsent,
    hasAnalyticsConsent,
    consentUnknownOnServer
  );

  return (
    <div className="border-border flex items-center justify-between gap-4 rounded-(--radius-panel) border p-4">
      <Label htmlFor={SWITCH_ID}>Analytics cookies (PostHog)</Label>
      <Switch
        checked={analyticsAllowed === true}
        disabled={analyticsAllowed === null}
        id={SWITCH_ID}
        onCheckedChange={(checked) =>
          setCookieConsent(checked ? "accepted" : "rejected")
        }
      />
    </div>
  );
}
