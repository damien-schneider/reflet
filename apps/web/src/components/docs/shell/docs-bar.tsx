import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { GithubMark } from "@/components/brand/github-mark";
import { RefletLockup } from "@/components/brand/reflet-lockup";
import { DocsSearch } from "@/components/docs/search/docs-search";
import { DOCS_MAIN_ID } from "@/components/docs/shell/docs-landmarks";
import { DocsMenuDrawer } from "@/components/docs/shell/docs-menu-drawer";
import { GITHUB_URL } from "@/components/marketing/site-links";

function SkipLink() {
  return (
    <a
      className="bg-popover text-foreground shadow-floating focus:outline-ring absolute top-2 left-4 z-10 -translate-y-24 rounded-lg px-4 py-3 focus:translate-y-0 focus:outline-2"
      href={`#${DOCS_MAIN_ID}`}
    >
      <Text size="label" weight="medium">
        Skip to content
      </Text>
    </a>
  );
}

function DocsHome() {
  return (
    <Link
      aria-label="Reflet Docs"
      className="focus-visible:outline-ring flex shrink-0 items-center gap-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 lg:w-57.25"
      href="/docs"
    >
      <RefletLockup />
      <Text size="body-lg" tone="muted" weight="medium">
        Docs
      </Text>
    </Link>
  );
}

export function DocsBar() {
  return (
    <header className="bg-background/90 sticky top-0 z-40 backdrop-blur-sm">
      <SkipLink />
      <div className="flex h-16 items-center gap-3 px-5 sm:px-6">
        <DocsHome />
        <div className="flex min-w-0 flex-1 justify-end md:justify-start">
          <DocsSearch />
        </div>
        <div className="flex shrink-0 items-center gap-1 max-lg:hidden">
          <ButtonLink
            href={GITHUB_URL}
            rel="noopener"
            target="_blank"
            variant="quiet"
          >
            <GithubMark />
            GitHub
          </ButtonLink>
          <ButtonLink render={<Link href="/" />} variant="ghost">
            <ArrowLeft aria-hidden="true" />
            Back to reflet.app
          </ButtonLink>
        </div>
        <DocsMenuDrawer />
      </div>
    </header>
  );
}
