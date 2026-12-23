"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useHasScrolled } from "@/hooks/use-has-scrolled";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ConsentValue } from "@/lib/cookie-consent";
import {
  getCookieConsent,
  setCookieConsent,
  subscribeToCookieConsent,
} from "@/lib/cookie-consent";

const CHOICES = [
  { label: "Decline", value: "rejected" },
  { label: "Allow", value: "accepted" },
] as const satisfies { label: string; value: ConsentValue }[];

/** Not asked yet, and not inside the preview of another page. */
const isQuestionOpen = () =>
  getCookieConsent() === null && window.self === window.top;
const isQuestionOpenOnServer = () => false;

/** Waiting costs nothing: analytics stay off until there is an answer. */
function useIsBannerDue(isDashboard: boolean) {
  const isOpen = useSyncExternalStore(
    subscribeToCookieConsent,
    isQuestionOpen,
    isQuestionOpenOnServer
  );
  const isPhone = useIsMobile();
  const hasScrolled = useHasScrolled();

  return isOpen && (!isPhone || (hasScrolled && !isDashboard));
}

export function CookieConsentBanner() {
  const isDashboard = (usePathname() ?? "/").startsWith("/dashboard");
  const isDue = useIsBannerDue(isDashboard);

  if (!isDue) {
    return null;
  }

  return (
    <section
      aria-label="Cookie consent"
      className={cn(
        "bg-popover shadow-floating fixed z-50 flex items-center gap-3 rounded-xl p-2 pl-4 max-md:inset-x-3 max-md:bottom-3 md:bottom-4 md:w-80 md:flex-col md:items-stretch md:p-4",
        "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300",
        "max-md:[body:has(#comment-dock)_&]:bottom-20 max-lg:[body:has(#phone-bar)_&]:bottom-20",
        isDashboard ? "md:left-18" : "md:left-4"
      )}
      id="cookie-question"
    >
      <Text as="p" className="flex-1 text-pretty" size="label" tone="muted">
        Allow analytics cookies?{" "}
        <span className="max-md:hidden">
          They show us which pages help and which do not.{" "}
        </span>
        <TextLink render={<Link href="/cookies" />}>Cookie policy</TextLink>
      </Text>
      <div className="flex shrink-0 gap-2">
        {CHOICES.map(({ label, value }) => (
          <Button
            className="max-md:h-11 md:flex-1"
            key={value}
            onClick={() => setCookieConsent(value)}
            size="md"
            variant="surface"
          >
            {label}
          </Button>
        ))}
      </div>
    </section>
  );
}
