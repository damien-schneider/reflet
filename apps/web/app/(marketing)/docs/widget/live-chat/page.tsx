import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";

const PAGE = WIDGET_PAGES.chat;

export const metadata = docsMetadata(PAGE);

const EMBED = `<script
  src="https://www.reflet.app/widget/reflet-widget.v1.js"
  data-widget-id="YOUR_WIDGET_ID"
></script>`;

const METHODS = `// Once the script has started.
const chat = window.__refletWidgetInstance;
chat.open();
chat.close();
chat.destroy();`;

const OPTIONS = [
  ["Greeting", "The first line people see. A line under it is optional."],
  ["Color", "The launcher, the buttons and the focus rings."],
  ["Position", "Bottom right or bottom left."],
  [
    "Show the chat bubble",
    "On by default. Turn it off to open the chat from a button of your own.",
  ],
  ["Open when the page loads", "Off by default. It does not take the focus."],
  ["Z-index", "Under Advanced. Raise it if the chat hides behind your page."],
] as const;

export default function LiveChatPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="embed" page={PAGE}>
        <DocsList
          items={[
            "Open Settings, Widgets, then Support chat, and add a chat. Admins can do this.",
            "Turn on support if the page says it is off. Until then the chat stays hidden.",
            "Copy the tag into the HTML of every page. The one below shows its shape.",
          ]}
          ordered
        />
        <CodeBlock code={EMBED} language="html" />
        <DocsText>
          People write without an account. Their message lands in the Inbox, and
          your answer shows in the same window. After the first message they can
          leave an email. Once they confirm it, answers go there too.
        </DocsText>
      </DocsSection>
      <DocsSection id="settings" page={PAGE}>
        <ReferenceTable
          columns={[
            { kind: "name", label: "Setting" },
            { kind: "text", label: "What it does" },
          ]}
          rows={OPTIONS.map(([name, description]) => ({
            cells: [name, description],
            key: name,
          }))}
        />
        <DocsText>
          A site picks up new settings on the next page load, with the same tag.
          The chat is light. Add `data-theme="dark"` to the tag, or
          `data-theme="auto"` to follow the visitor’s system. If you delete a
          chat, its tag stops working and the conversations stay in the Inbox.
        </DocsText>
      </DocsSection>
      <DocsSection id="identity" page={PAGE}>
        <DocsList
          items={[
            "A random id in the browser’s storage, `reflet_visitor_id`, keeps the conversation together. On another device, or after clearing storage, people start a new one.",
            "It is not a sign-in. Two people who share a browser share the conversation, and an email someone types is not checked against your accounts.",
            "Each message comes with the address of the page, the page before it, the browser, its language and its time zone. Keep secrets out of your addresses.",
          ]}
        />
      </DocsSection>
      <DocsSection id="limits" page={PAGE}>
        <CodeBlock code={METHODS} language="ts" />
        <DocsList
          items={[
            "A message holds 10,000 characters and up to 10 files: PNG, JPEG, WebP, GIF or PDF, 10 MB each. Your team and the visitor see the same files.",
            "If a message cannot be sent, it stays in the conversation with a Try again button.",
            "New answers arrive within about five seconds.",
            "No bubble? Check that support is on, that the id in the tag is right, and that your page may load scripts from `www.reflet.app` and store data in the browser.",
          ]}
        />
        <DocsText>
          To collect requests instead of conversations, use the [feedback
          collector](/docs/widget/floating-feedback).
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
