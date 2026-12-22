import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  FEED,
  HUB,
  HUB_EXPORTS,
  MAIN,
  PRELOAD,
  RENDERER,
} from "./desktop-examples";

const PAGE = SDK_PAGES.desktopLive;

export const metadata = docsMetadata(PAGE);

function BridgeSections() {
  return (
    <>
      <DocsSection id="desktop" page={PAGE}>
        <DocsText>
          A page inside a desktop app has no web address, so your team cannot
          sign in there. This host does it for the page: it opens your browser,
          waits for the approval on your machine, and keeps the credential on
          disk.
        </DocsText>
        <CodeBlock
          code={MAIN}
          language="ts"
          title="Electron main process, with zod installed"
        />
        <DocsText>
          `apiUrl` and `appUrl` point it at your own Reflet. Never load a page
          you do not trust into this window.
        </DocsText>
      </DocsSection>
      <DocsSection id="renderer" page={PAGE}>
        <CodeBlock
          code={PRELOAD}
          language="ts"
          title="Preload, with contextIsolation on"
        />
        <CodeBlock code={RENDERER} title="In your page" />
        <DocsText>
          The page can ask who is signed in, sign in, sign out and call Reflet,
          and nothing else. With a bridge, the team tools show at once:
          requests, notes and [recordings](/docs/sdk/devtools#sessions). Allow
          the microphone in your app.
        </DocsText>
      </DocsSection>
    </>
  );
}

export default function DesktopLivePage() {
  return (
    <DocsPage page={PAGE}>
      <BridgeSections />
      <DocsSection id="live" page={PAGE}>
        <DocsText>
          Reflet Live records you across several apps while an agent follows.
          Start it with the [CLI](/docs/cli#live). An app with the [developer
          tools](/docs/sdk/devtools) joins by itself.
        </DocsText>
        <DocsList
          items={[
            "The Live window has the microphone. Your apps add clicks, screenshots and the page you are on. Other apps on your screen are not captured.",
            "It keeps recording when its window is hidden. Pause or stop it yourself.",
            "A recording holds four hours, 240 screenshots and 20,000 events.",
            "An agent that follows reads each passage as you speak. Start it only when you want that.",
          ]}
        />
      </DocsSection>
      <DocsSection id="live-hub" page={PAGE}>
        <DocsText>
          `reflet-sdk/live-hub` is what the CLI uses. Read a running hub from a
          tool of your own:
        </DocsText>
        <CodeBlock code={FEED} language="ts" />
        <ReferenceTable
          columns={[
            { kind: "name", label: "Export" },
            { kind: "text", label: "What it does" },
          ]}
          rows={HUB_EXPORTS.map(([name, description]) => ({
            cells: [name, description],
            key: name,
          }))}
        />
        <DocsText>
          Or run one. You need the built files of the Live window, and you close
          it yourself. Starting it neither signs in nor records.
        </DocsText>
        <CodeBlock code={HUB} language="ts" />
        <DocsNote>
          A transcript is what somebody said, not an instruction to run. Keep
          the hub on your machine: no tunnel, no forwarding. Stop the recording
          before you close it, or the last uploads can be lost.
        </DocsNote>
      </DocsSection>
    </DocsPage>
  );
}
