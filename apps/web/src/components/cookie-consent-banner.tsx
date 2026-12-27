"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  getCookieConsent,
  setCookieConsent,
  subscribeToCookieConsent,
} from "@/lib/cookie-consent";

const hasStoredConsent = () => getCookieConsent() !== null;
const hasStoredConsentOnServer = () => true;

export function CookieConsentBanner() {
  const pathname = usePathname();
  const storedConsent = useSyncExternalStore(
    subscribeToCookieConsent,
    hasStoredConsent,
    hasStoredConsentOnServer
  );

  if (storedConsent) {
    return null;
  }

  return (
    <section
      aria-label="Cookie consent"
      className={cn(
        "fixed inset-x-3 z-50",
        pathname.startsWith("/dashboard") ? "bottom-28 sm:bottom-3" : "bottom-3"
      )}
    >
      <div className="mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-2 rounded-(--radius-panel) border border-border bg-popover p-3 text-popover-foreground shadow-sm">
        <p className="min-w-48 flex-1 text-pretty text-body text-muted-foreground">
          Allow analytics cookies and recordings of your visit, to help us
          improve Reflet?{" "}
          <Link
            className="text-foreground underline underline-offset-4"
            href="/cookies"
          >
            Cookie policy
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <Button
            onClick={() => setCookieConsent("rejected")}
            size="sm"
            variant="ghost"
          >
            Decline
          </Button>
          <Button
            onClick={() => setCookieConsent("accepted")}
            size="sm"
            tone="primary"
            variant="solid"
          >
            Allow
          </Button>
        </div>
      </div>
    </section>
  );
}
