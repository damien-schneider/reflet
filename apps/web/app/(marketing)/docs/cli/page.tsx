import { CommandRow } from "@/components/developer/command-row";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import {
  HELP_CODE,
  INIT_CODE,
  INIT_NOTES,
  INSTALL_CODE,
  LIVE_CODE,
  LOGIN_CODE,
  QUEUE_CODE,
  WATCH_NOTES,
} from "./cli-docs-data";
import { CommandsSection } from "./commands-section";

const PAGE = REFERENCE_PAGES.cli;

export const metadata = docsMetadata(PAGE);

function ConnectSection() {
  return (
    <DocsSection id="connect" page={PAGE}>
      <DocsText>
        You need Node.js 18 or newer. Nothing has to be installed first.
      </DocsText>
      <CodeBlock code={HELP_CODE} language="bash" />
      <DocsText>
        To work with your workspace, sign in with a secret key. An owner or
        admin makes one in Developers, Keys.
      </DocsText>
      <CodeBlock code={LOGIN_CODE} language="bash" />
      <DocsText>
        The key is stored in `~/.reflet/config.json`, readable by you alone. You
        see it while you type it. In CI, set `REFLET_API_KEY` from your secret
        store instead of signing in. To sign out, delete that file and revoke
        the key.
      </DocsText>
    </DocsSection>
  );
}

function WidgetSection() {
  return (
    <DocsSection id="widget" page={PAGE}>
      <CodeBlock code={INIT_CODE} language="bash" />
      <DocsList items={INIT_NOTES} />
      <DocsText>
        To do it yourself, follow the [setup
        guide](/docs/widget/floating-feedback).
      </DocsText>
    </DocsSection>
  );
}

function WorkflowSection() {
  return (
    <DocsSection id="workflow" page={PAGE}>
      <CodeBlock code={INSTALL_CODE} language="bash" />
      <DocsText>
        This writes two workflows, `reflet` and `reflet-live`, to
        `.agents/skills` and `.claude`. It replaces your own changes to those
        files, and adds `.reflet/` to `.gitignore` when you have one.
      </DocsText>
      <DocsText>
        Start them with `/reflet` or `/reflet-live` in Claude Code, and with
        `$reflet` or `$reflet-live` in Codex. Add the id of a request to work on
        that one alone. For another agent, copy the text:
      </DocsText>
      <CommandRow
        command="npx reflet-cli prompt agent"
        copyLabel="Copy the command"
      />
    </DocsSection>
  );
}

function QueueSection() {
  return (
    <DocsSection id="queue" page={PAGE}>
      <CodeBlock code={QUEUE_CODE} language="bash" />
      <DocsText>
        The queue is sorted by priority, then votes, then age. It leaves out
        requests that somebody took in the last two hours. After two hours a
        request is free again, but it stays in progress, so move it back
        yourself.
      </DocsText>
      <DocsNote>
        These commands change your workspace. A comment is posted in its name,
        and everyone who can open the request can read it.
      </DocsNote>
      <DocsText>
        Screenshots can show private data. They land in `.reflet/`: keep that
        folder out of git.
      </DocsText>
    </DocsSection>
  );
}

function LiveSection() {
  return (
    <DocsSection id="live" page={PAGE}>
      <DocsText>
        Talk while you click through your app, and an agent works on what you
        say.
      </DocsText>
      <CodeBlock code={LIVE_CODE} language="bash" />
      <DocsText>
        `live` opens a small window that stays above your apps on a Mac, and a
        browser window elsewhere. Connect an app with the [developer
        tools](/docs/sdk/devtools#access) first, then press Record. The window
        shows the workspace it records into, and what you record is [sent
        there](/docs/sdk/devtools#sessions).
      </DocsText>
      <DocsList items={WATCH_NOTES} />
    </DocsSection>
  );
}

export default function CliDocsPage() {
  return (
    <DocsPage page={PAGE}>
      <ConnectSection />
      <WidgetSection />
      <WorkflowSection />
      <QueueSection />
      <LiveSection />
      <CommandsSection />
      <DocsSection id="environment" page={PAGE}>
        <DocsText>
          `REFLET_API_KEY` replaces the stored key and `REFLET_API_URL` the
          stored address, for as long as they are set. Neither is the public key
          that `init` writes for your app.
        </DocsText>
        <DocsText>
          An error goes to stderr and exits with 1. Nothing is tried twice, so
          check what happened before you repeat a command that changes
          something. The messages are the ones of the [API](/docs/api#errors).
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
