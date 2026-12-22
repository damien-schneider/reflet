import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { PropsTable } from "@/components/docs/reference/props-table";
import {
  NEXT_CUSTOM_ROUTE,
  NEXT_ROUTE,
  OPTIONS,
  VITE_PLUGIN,
} from "./devtools-examples";
import { RecordingSection, TroubleSection } from "./session-sections";

const PAGE = SDK_PAGES.devtools;

export const metadata = docsMetadata(PAGE);

function AccessSection() {
  return (
    <DocsSection id="access" page={PAGE}>
      <DocsList
        items={[
          "**While you develop**, notes and sources work without signing in. For the board and recordings, choose Connect in the panel and approve your workspace. The credential stays on your disk, in `~/.reflet/devtools/`, and never reaches the page.",
          "**On a deployed site**, open a page with `?reflet-team` and sign in. That gives you recordings, not sources. The site has to be on the key’s list of domains.",
          "**In a desktop app**, use the [desktop bridge](/docs/sdk/desktop-live#desktop).",
        ]}
      />
      <DocsText>
        The `userToken` of your customers never opens these tools. To leave them
        out, set `devtools` or `teamTools` to `false` on
        [`RefletFeedback`](/docs/widget/floating-feedback#props).
      </DocsText>
    </DocsSection>
  );
}

export default function DevtoolsPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="nextjs" page={PAGE}>
        <DocsText>
          Add the [feedback collector](/docs/widget/floating-feedback) to your
          layout, then this route. `npx reflet-cli init` writes both.
        </DocsText>
        <CodeBlock
          code={NEXT_ROUTE}
          language="ts"
          title="app/api/reflet-devtools/[...path]/route.ts"
        />
        <DocsText>
          Outside development, the route answers 404. To change an option,
          create it yourself:
        </DocsText>
        <CodeBlock code={NEXT_CUSTOM_ROUTE} language="ts" />
      </DocsSection>
      <DocsSection id="vite" page={PAGE}>
        <DocsText>
          Add the collector and this plugin. It only runs in the development
          server.
        </DocsText>
        <CodeBlock code={VITE_PLUGIN} language="ts" title="vite.config.ts" />
        <PropsTable nameLabel="Option, for both" props={OPTIONS} />
      </DocsSection>
      <AccessSection />
      <DocsSection id="notes" page={PAGE}>
        <DocsText>
          Pick an element to write a note, see its React components and open the
          line in your editor. Notes stay in this browser until you send them to
          the board or copy them for an agent.
        </DocsText>
        <DocsText>
          Sending makes an internal request with the page, the element and a
          close-up. If the close-up fails, the request exists already: add the
          image again instead of sending twice.
        </DocsText>
      </DocsSection>
      <RecordingSection />
      <TroubleSection />
    </DocsPage>
  );
}
