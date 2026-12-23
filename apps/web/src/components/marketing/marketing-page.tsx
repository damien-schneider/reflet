import type { ReactNode } from "react";
import { SiteClosing } from "@/components/marketing/site-closing";
import { SiteFooter } from "@/components/marketing/site-footer";
import { MARKETING_MAIN_ID } from "@/components/marketing/site-links";
import { SiteNavigation } from "@/components/marketing/site-navigation";

interface MarketingPageProps {
  children: ReactNode;
  /** The "They're already asking." block above the footer. */
  closing?: boolean;
}

/** Navigation, closing and footer shared by every page of reflet.app. */
export function MarketingPage({
  children,
  closing = true,
}: MarketingPageProps) {
  return (
    <div className="flex min-h-svh flex-col" data-scale="marketing">
      <SiteNavigation />
      <main className="flex-1" id={MARKETING_MAIN_ID} tabIndex={-1}>
        {children}
      </main>
      {closing ? <SiteClosing /> : null}
      <SiteFooter />
    </div>
  );
}
