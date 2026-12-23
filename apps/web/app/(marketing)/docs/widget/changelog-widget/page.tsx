import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { InstallCommand } from "@/components/docs/code/install-command";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  CARD,
  METHODS,
  OPTIONS,
  OWN_BUTTON,
  REACT_BUTTON,
} from "./changelog-examples";

const PAGE = WIDGET_PAGES.changelog;

export const metadata = docsMetadata(PAGE);

export default function ChangelogWidgetPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="script-tag" page={PAGE}>
        <DocsText>
          This puts a card in the corner when there is something new. You need a
          published release and a public portal.
        </DocsText>
        <CodeBlock code={CARD} language="html" />
        <DocsText>
          To open the panel from your own button, mark the button and use the
          `trigger` mode. The badge shows how many releases are new.
        </DocsText>
        <CodeBlock code={OWN_BUTTON} language="html" />
      </DocsSection>
      <DocsSection id="react" page={PAGE}>
        <InstallCommand packages="reflet-sdk" />
        <CodeBlock code={REACT_BUTTON} />
        <DocsText>
          The component loads the script for you, so leave the script tag out.
          Render it once, and give it the key: it does not read
          `RefletProvider`. To draw releases yourself, use
          [`useChangelog`](/docs/sdk/react-hooks#queries).
        </DocsText>
      </DocsSection>
      <DocsSection id="configuration" page={PAGE}>
        <DocsText>
          Write options as attributes on the script, or set
          `window.RefletChangelog` before it. The object wins. In React, they
          are props.
        </DocsText>
        <ReferenceTable
          columns={[
            { kind: "name", label: "Option and attribute" },
            { kind: "code", label: "Value" },
            { kind: "text", label: "What it does" },
          ]}
          rows={OPTIONS.map(([name, type, description]) => ({
            cells: [name, type, description],
            key: name,
          }))}
        />
      </DocsSection>
      <DocsSection id="api" page={PAGE}>
        <CodeBlock code={METHODS} language="ts" />
        <DocsText>
          `onOpen`, `onClose` and `onEntryClick` are functions, so they go in
          the object or in React props. `onEntryClick` gets the release: `id`,
          `title`, `items`, and when set `description`, `version` and
          `publishedAt`.
        </DocsText>
      </DocsSection>
      <DocsSection id="features" page={PAGE}>
        <DocsList
          items={[
            "Opening the panel or closing the card marks everything as read.",
            "The date of the last release seen is kept in this browser. It does not follow people to another device.",
            "The number counts new releases among the ones loaded, 10 unless you change `maxEntries`.",
            "Your button has to be in the page before the script starts.",
            "Releases load once per page. If that fails, the panel shows the reason and a Retry button.",
            "The script takes the name `window.Reflet`. If the feedback board is on the same page, set that one up with attributes or `RefletFeedbackConfig`.",
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
