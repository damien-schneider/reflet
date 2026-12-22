import { generateSetupPrompt } from "reflet-cli/prompt";
import { CommandRow } from "@/components/developer/command-row";
import { CopyPrompt } from "@/components/developer/copy-prompt";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";

const PAGE = START_PAGES.installWithAgent;

export const metadata = docsMetadata(PAGE);

export default function InstallWithAgentPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="prompt" page={PAGE}>
        <CopyPrompt prompt={generateSetupPrompt()} title="Setup prompt" />
        <DocsText>
          Open Developers, Install in your workspace to copy the same prompt
          with your own public key in it. The key is safe in the browser. If you
          start from this page, replace `fb_pub_xxx`.
        </DocsText>
        <DocsText>In a terminal, the command below prints it too.</DocsText>
        <CommandRow command="npx reflet-cli prompt" />
      </DocsSection>
      <DocsSection id="what-it-does" page={PAGE}>
        <DocsList
          items={[
            "Finds the framework, the package manager and the file every page goes through.",
            "In a React app, installs `reflet-sdk` and adds one `RefletFeedback` to that file. Anywhere else, adds one script tag to the base template.",
            "Puts the public key in the env file your framework reads in the browser.",
            "If your app has accounts, passes the signed-in person along. For votes and comments it adds a small server route that calls `signUser` with your secret key.",
            "In development, connects the tools that open the source of what you point at.",
          ]}
          ordered
        />
        <DocsNote>
          Read the change before you merge it. The secret key belongs in a
          server-only variable. If you see `fb_sec_` in browser code, delete
          that key in Developers, Keys and create a new one.
        </DocsNote>
      </DocsSection>
      <DocsSection id="check" page={PAGE}>
        <DocsText>
          Start your app, press the Feedback button and send a line. The Install
          page in your workspace notices the first report by itself, and tells
          you when a site was refused because its domain is not on the key.
        </DocsText>
        <CommandRow command="npx reflet-cli doctor" />
        <DocsText>
          `doctor` checks the files: the package, the entry file, the component
          and the key. It does not call Reflet.
        </DocsText>
      </DocsSection>
      <DocsSection id="after" page={PAGE}>
        <DocsText>
          Once requests arrive, the same agent can fix them. This writes the
          workflow into your repository as a skill. It does not start anything
          on its own.
        </DocsText>
        <CommandRow command="npx reflet-cli agent install" />
        <DocsText>
          Then type `/reflet` in Claude Code or `$reflet` in Codex. The [CLI
          guide](/docs/cli#workflow) explains what the agent reads and what it
          may change.
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
