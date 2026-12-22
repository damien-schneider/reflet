import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { GuideRows } from "@/components/docs/page/guide-rows";
import { DocsText } from "@/components/docs/prose/docs-prose";
import { ComponentPreview } from "@/components/docs/registry/component-preview";
import { SweepCornerPreview } from "@/components/docs/registry/feedback-card-previews";
import { TrackViewPreview } from "@/components/docs/registry/milestone-view-previews";

const PAGE = COMPONENT_PAGES.overview;

export const metadata = docsMetadata(PAGE);

export default function ComponentsOverviewPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="get-started" page={PAGE}>
        <GuideRows
          guides={[
            {
              description: "What your app needs, one command and a first card.",
              href: COMPONENT_PAGES.installation.href,
              title: "Install a component",
            },
            {
              description: "Tokens, tag colors, dark mode and accessibility.",
              href: COMPONENT_PAGES.theming.href,
              title: "Theming",
            },
          ]}
        />
      </DocsSection>
      <DocsSection id="feedback-cards" page={PAGE}>
        <ComponentPreview>
          <SweepCornerPreview />
        </ComponentPreview>
        <DocsText>
          Vote on it: the count lives in the page and nothing is sent to Reflet.
          [Install the feedback
          card](/docs/components/feedback-cards/sweep-corner).
        </DocsText>
      </DocsSection>
      <DocsSection id="milestone-views" page={PAGE}>
        <ComponentPreview>
          <TrackViewPreview />
        </ComponentPreview>
        <DocsText>
          Pick a milestone to see its count. [Prepare your
          data](/docs/components/milestone-views), then [install the
          track](/docs/components/milestone-views/track).
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
