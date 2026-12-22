import { CommandRow } from "@/components/developer/command-row";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import { PropsTable } from "@/components/docs/reference/props-table";
import { PROPS } from "./collector-props";
import { OWN_BUTTON } from "./framework-code";
import { SetupSection } from "./setup-section";
import { DevtoolsSection, SessionsSection } from "./team-sections";

const PAGE = WIDGET_PAGES.feedbackCollector;

export const metadata = docsMetadata(PAGE);

function PrivacySection() {
  return (
    <DocsSection id="good-to-know" page={PAGE}>
      <DocsNote>
        Blur draws over a copy. The original screenshot is stored too. If a page
        shows something nobody should see, remove the screenshot, or turn
        `captureOnOpen` off.
      </DocsNote>
      <DocsList
        items={[
          "`data-reflet-redact` on an element removes its text from the markup of a picked element. It does not hide it from screenshots.",
          "Addresses are sent without the part after `#`, and values that look like credentials are masked. Text that people type is sent as it is.",
          "Your portal never shows the context of a report. It can show the message: at once, or after your team approves it when Approve requests first is on.",
          "Images from other sites, frames and canvas can be missing from a screenshot. The report can always be sent without one.",
          "If images fail to upload, nothing is sent and the draft stays. If they fail to attach afterwards, Retry attachments does not send the report twice.",
          "Turned screenshots off in Settings, Widgets? Then set `captureOnOpen` to `false` as well, because the server refuses the images.",
        ]}
      />
    </DocsSection>
  );
}

export default function FloatingFeedbackPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="install" page={PAGE}>
        <DocsText>
          Run this in your project. It finds your framework, adds the package,
          stores your public key and puts the component in the right file.
        </DocsText>
        <CommandRow command="npx reflet-cli init" />
        <DocsText>
          Developers, Install shows the same command with your key in it. Or
          [let your agent do it](/docs/install-with-agent).
        </DocsText>
      </DocsSection>
      <SetupSection />
      <DocsSection id="report-contents" page={PAGE}>
        <DocsList
          items={[
            "The message. Its first line becomes the title. People who are not signed in can leave an email, or skip it.",
            "Screenshots of the page, without asking for screen sharing. People can draw, write, point and blur.",
            "The element they picked: its selector, its markup and, when React knows it, the component and the file.",
            "Where they were: address, page title, browser, system, device, window size, language, time zone, console errors and your `metadata`.",
          ]}
        />
      </DocsSection>
      <DocsSection id="props" page={PAGE}>
        <PropsTable props={PROPS} />
        <DocsText>To use a button of your own:</DocsText>
        <CodeBlock code={OWN_BUTTON} />
      </DocsSection>
      <DocsSection id="identified-users" page={PAGE}>
        <DocsText>
          Pass `user` to put a name on reports and skip the email question.
          Anyone can change that in their browser, so it proves nothing. Pass a
          `userToken` when you need to be sure: your server [signs it for the
          signed-in person](/docs/sdk/installation#user-signing).
        </DocsText>
      </DocsSection>
      <DevtoolsSection />
      <SessionsSection />
      <PrivacySection />
    </DocsPage>
  );
}
