import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { GithubMark } from "@/components/brand/github-mark";
import { RefletLockup } from "@/components/brand/reflet-lockup";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import {
  GITHUB_URL,
  MARKETING_MAIN_ID,
  START_HREF,
} from "@/components/marketing/site-links";
import { SiteMobileMenu } from "@/components/marketing/site-mobile-menu";
import { SiteNavLinks } from "@/components/marketing/site-nav-links";

export function SiteNavigation() {
  return (
    <header className="sticky top-0 isolate z-40">
      <div
        aria-hidden="true"
        className="bg-background/90 pointer-events-none absolute inset-x-0 top-0 -bottom-5 -z-10 [mask-image:linear-gradient(to_bottom,black_calc(100%-1.25rem),transparent)] backdrop-blur-sm"
      />
      <a
        className="bg-popover text-foreground shadow-floating absolute top-3 left-5 z-10 -translate-y-24 rounded-lg px-4 py-3 focus:translate-y-0"
        href={`#${MARKETING_MAIN_ID}`}
      >
        <Text size="label" weight="medium">
          Skip to content
        </Text>
      </a>
      <MarketingContainer className="flex h-16 items-center gap-8 lg:h-19">
        <Link className="flex rounded-sm" href="/">
          <RefletLockup />
        </Link>
        <SiteNavLinks />
        <div className="ml-auto flex items-center gap-2 lg:gap-6">
          <Text className="max-lg:hidden" size="label" weight="medium">
            <a
              className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 rounded-sm py-2 transition-colors"
              href={GITHUB_URL}
              rel="noopener"
              target="_blank"
            >
              <GithubMark className="text-foreground" />
              GitHub
            </a>
          </Text>
          <ButtonLink
            className="max-lg:hidden"
            render={<Link href={START_HREF} />}
            size="sm"
            variant="ghost"
          >
            Sign in
          </ButtonLink>
          <ButtonLink
            className="max-[19rem]:hidden"
            render={<Link href={START_HREF} />}
            size="sm"
            tone="primary"
            variant="solid"
          >
            Start for free
          </ButtonLink>
          <SiteMobileMenu />
        </div>
      </MarketingContainer>
    </header>
  );
}
