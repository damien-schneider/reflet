import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";

const PAGE = WIDGET_PAGES.feedbackCollector;

export function DevtoolsSection() {
  return (
    <DocsSection id="devtools" page={PAGE}>
      <DocsText>
        While you develop, the same component shows a toolbar to your team:
        point at an element, open its source, read the requests of this page and
        record a session. None of it is in a production build.
      </DocsText>
      <DocsText>
        Opening source files needs a small route on your development server.
        [Developer tools](/docs/sdk/devtools) sets it up for Next.js and Vite.
      </DocsText>
    </DocsSection>
  );
}

export function SessionsSection() {
  return (
    <DocsSection id="sessions" page={PAGE}>
      <DocsText>
        Your team can use the same tools on a deployed site. Open a page with
        `?reflet-team` at the end of its address, sign in to Reflet and approve
        the site.
      </DocsText>
      <DocsList
        items={[
          "The site has to be on the key's list of domains, in Developers, Keys. A key without a list cannot open team tools.",
          "The address alone gives nothing away. Reflet checks that you belong to the workspace.",
          "Set `teamTools={false}` to leave them out. `enabled={false}` only hides the button for your users.",
        ]}
      />
      <DocsText>
        [Recordings](/docs/sdk/devtools#sessions) explains what is captured and
        where it goes. In a desktop app, use the [desktop
        bridge](/docs/sdk/desktop-live).
      </DocsText>
    </DocsSection>
  );
}
