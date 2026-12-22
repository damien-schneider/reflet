import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { RefletLockup } from "@/components/brand/reflet-lockup";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { FOOTER_GROUPS } from "@/components/marketing/site-links";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const LINK_CLASS =
  "text-muted-foreground hover:text-foreground focus-visible:outline-ring inline-flex min-h-7 items-center rounded-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:min-h-11";

function FooterLink({ href, label }: { href: string; label: string }) {
  if (href.startsWith("https://")) {
    return (
      <a className={LINK_CLASS} href={href} rel="noopener" target="_blank">
        {label}
      </a>
    );
  }
  return (
    <Link className={LINK_CLASS} href={href}>
      {label}
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <MarketingContainer className="grid gap-12 pt-18 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:grid-cols-[1fr_auto]">
        <div className="flex flex-col items-start gap-3.5">
          <Link
            className="focus-visible:outline-ring rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
            href="/"
          >
            <RefletLockup />
          </Link>
          <Text size="caption" tone="muted">
            Good feedback comes full circle.
          </Text>
          <div className="mt-auto flex items-center gap-2 pt-6">
            <Text size="caption" tone="muted">
              © {new Date().getFullYear()} Reflet
            </Text>
            <ThemeToggle size="sm" />
          </div>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-[repeat(3,10rem)] sm:gap-12"
        >
          {FOOTER_GROUPS.map((group) => (
            <div key={group.label}>
              <Heading level={2} size="caption" weight="medium">
                {group.label}
              </Heading>
              <ul className="mt-2 flex flex-col">
                {group.links.map((link) => (
                  <Text as="li" key={link.href} size="caption">
                    <FooterLink href={link.href} label={link.label} />
                  </Text>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </MarketingContainer>
    </footer>
  );
}
