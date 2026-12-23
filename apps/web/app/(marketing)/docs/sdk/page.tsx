import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { InstallCommand } from "@/components/docs/code/install-command";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { GuideRows } from "@/components/docs/page/guide-rows";
import { DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";

const PAGE = SDK_PAGES.overview;

export const metadata = docsMetadata(PAGE);

const QUICKSTART = `import { Reflet } from "reflet-sdk";

const reflet = new Reflet({ publicKey: "fb_pub_xxx" });

const { feedbackId, isApproved } = await reflet.create({
  title: "Keep my filters",
  description: "Opening a request and going back resets them.",
});

const { items, total, hasMore } = await reflet.list({
  sortBy: "newest",
  limit: 20,
});`;

const GUIDES = [
  {
    description: "Your key, and a token that proves who is signed in.",
    href: SDK_PAGES.installation.href,
    title: "Installation and identity",
  },
  {
    description: "Read requests, post, vote, comment and handle errors.",
    href: SDK_PAGES.client.href,
    title: "JavaScript client",
  },
  {
    description: "The same calls as hooks, for an interface of your own.",
    href: SDK_PAGES.hooks.href,
    title: "React hooks",
  },
  {
    description: "Show a survey, or draw its questions yourself.",
    href: SDK_PAGES.surveys.href,
    title: "Surveys",
  },
  {
    description: "Notes, sources and recordings while you develop.",
    href: SDK_PAGES.devtools.href,
    title: "Devtools and sessions",
  },
  {
    description: "Team tools in a desktop app, and the local Live hub.",
    href: SDK_PAGES.desktopLive.href,
    title: "Desktop and Live",
  },
] as const;

const ENTRY_POINTS = [
  ["reflet-sdk", "The client, the types and the error classes."],
  ["reflet-sdk/server", "`signUser` and `verifyUser`. For your server."],
  [
    "reflet-sdk/react",
    "The provider, the hooks, a small form, the changelog and surveys.",
  ],
  [
    "reflet-sdk/feedback",
    "The [feedback collector](/docs/widget/floating-feedback).",
  ],
  ["reflet-sdk/surveys", "Survey rendering, without showing them by itself."],
  [
    "reflet-sdk/devtools/next, /devtools/vite",
    "The route and the plugin for your development server.",
  ],
  [
    "reflet-sdk/desktop, /live-hub",
    "For Node processes with full access. Never import them in a page.",
  ],
] as const;

export default function SdkOverviewPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="quick-start" page={PAGE}>
        <InstallCommand packages="reflet-sdk" />
        <CodeBlock code={QUICKSTART} language="ts" />
        <DocsText>
          Take your public key from Developers, Keys. If the key has a list of
          domains, add your site to it. Posting works without signing in. Votes,
          comments and following need a [signed
          user](/docs/sdk/installation#user-signing).
        </DocsText>
        <DocsText>
          `isApproved` tells you if the request is on your portal already. It is
          false while the spam check runs, and until your team approves it when
          Approve requests first is on.
        </DocsText>
      </DocsSection>
      <DocsSection id="guides" page={PAGE}>
        <GuideRows guides={GUIDES} />
      </DocsSection>
      <DocsSection id="entry-points" page={PAGE}>
        <ReferenceTable
          columns={[
            { kind: "name", label: "Import" },
            { kind: "text", label: "What it holds" },
          ]}
          rows={ENTRY_POINTS.map(([name, description]) => ({
            cells: [name, description],
            key: name,
          }))}
        />
      </DocsSection>
    </DocsPage>
  );
}
