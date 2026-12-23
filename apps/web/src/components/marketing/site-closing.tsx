import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { MarketingContainer } from "@/components/marketing/marketing-container";
import { ClosingReflection } from "@/components/marketing/reflection/closing-reflection";
import { START_HREF } from "@/components/marketing/site-links";

const CLOSING_TITLE_ID = "marketing-closing-title";

export function SiteClosing() {
  return (
    <section aria-labelledby={CLOSING_TITLE_ID}>
      <MarketingContainer>
        <div className="border-line relative border-t pt-20 pb-16 lg:pt-35">
          <Heading
            className="-ml-[0.045em] [--text-display--line-height:0.94] [--text-display:var(--text-hero)]"
            id={CLOSING_TITLE_ID}
            level={2}
            size="display"
          >
            <span className="block">They’re already </span>
            <span className="block pb-1 lg:pb-4">asking.</span>
          </Heading>
          <ClosingReflection sourceId={CLOSING_TITLE_ID} />
          <div className="flex flex-col items-start gap-6 lg:absolute lg:top-70 lg:right-0 lg:w-99">
            <div className="text-prose">
              <Text as="p" size="body-lg">
                Drop Reflet into your app and start listening.
              </Text>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <ButtonLink
                render={<Link href={START_HREF} />}
                size="lg"
                tone="primary"
                variant="solid"
              >
                Start for free
              </ButtonLink>
              <Text size="caption" tone="muted">
                Free to start. No credit card.
              </Text>
            </div>
          </div>
        </div>
      </MarketingContainer>
    </section>
  );
}
