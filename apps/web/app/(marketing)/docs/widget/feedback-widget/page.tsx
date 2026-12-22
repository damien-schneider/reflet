import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { InstallCommand } from "@/components/docs/code/install-command";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  CALLBACKS,
  INLINE,
  METHODS,
  OPTIONS,
  REACT_BUTTON,
  REACT_DIALOG,
  SCRIPT_TAG,
  SIGNED_IN,
  SURVEY_CALLBACKS,
} from "./board-examples";

const PAGE = WIDGET_PAGES.feedbackBoard;

export const metadata = docsMetadata(PAGE);

function CallbackTable({
  callbacks,
}: {
  callbacks: readonly (readonly [string, string])[];
}) {
  return (
    <ReferenceTable
      columns={[
        { kind: "name", label: "Callback" },
        { kind: "text", label: "When, and with what" },
      ]}
      rows={callbacks.map(([name, description]) => ({
        cells: [name, description],
        key: name,
      }))}
    />
  );
}

function StartSection() {
  return (
    <DocsSection id="script-tag" page={PAGE}>
      <DocsText>
        Put this before the closing `body` tag. Your public key is already in it
        when you copy it from Developers, Install.
      </DocsText>
      <CodeBlock code={SCRIPT_TAG} language="html" />
      <DocsText>
        The button shows once your workspace answered. It stays hidden while
        your portal is private, or when the site is not on the key's list. The
        browser console says which.
      </DocsText>
      <DocsText>To place the board inside a page of your own:</DocsText>
      <CodeBlock code={INLINE} language="html" />
    </DocsSection>
  );
}

function OptionsSection() {
  return (
    <DocsSection id="configuration" page={PAGE}>
      <DocsText>
        Write options as attributes on the script: `data-public-key`,
        `data-mode`, `data-target-id`, `data-position`, `data-theme` and
        `data-color`. For the others, set `window.RefletFeedbackConfig` before
        the script. Use one or the other: the object wins.
      </DocsText>
      <ReferenceTable
        columns={[
          { kind: "name", label: "Option" },
          { kind: "code", label: "Value" },
          { kind: "text", label: "What it does" },
        ]}
        rows={OPTIONS.map(([name, type, description]) => ({
          cells: [name, type, description],
          key: name,
        }))}
      />
    </DocsSection>
  );
}

function SurveySection() {
  return (
    <DocsSection id="surveys" page={PAGE}>
      <DocsText>
        Active surveys show by themselves when their trigger fires, on private
        workspaces too. `track("event_name")` fires a survey that waits for that
        event. `showSurvey(id)` shows one on demand and returns `false` when
        this person cannot see it now.
      </DocsText>
      <DocsText>
        To follow along, put these functions under `survey` in the config
        object:
      </DocsText>
      <CallbackTable callbacks={SURVEY_CALLBACKS} />
      <DocsText>
        [Surveys](/docs/sdk/surveys) covers triggers and drawing one yourself.
      </DocsText>
    </DocsSection>
  );
}

function ReactSection() {
  return (
    <DocsSection id="react" page={PAGE}>
      <DocsText>
        `reflet-sdk/react` has a smaller form, without the board: a title, an
        optional message and an email. For screenshots, use the [feedback
        collector](/docs/widget/floating-feedback).
      </DocsText>
      <InstallCommand packages="reflet-sdk" />
      <CodeBlock code={REACT_BUTTON} />
      <DocsText>Or open the dialog yourself:</DocsText>
      <CodeBlock code={REACT_DIALOG} />
      <DocsText>
        Both take `theme`, `primaryColor`, `labels`, `onOpen`, `onClose` and
        `onSubmit`, and read the key and the user from `RefletProvider` when you
        leave them out. With `asChild`, `FeedbackButton` uses your own button
        and replaces its `onClick`.
      </DocsText>
    </DocsSection>
  );
}

export default function FeedbackWidgetPage() {
  return (
    <DocsPage page={PAGE}>
      <StartSection />
      <OptionsSection />
      <DocsSection id="user-identification" page={PAGE}>
        <DocsText>
          Anyone can post, unless you chose "Signed in users" under Settings,
          Widgets. Votes and comments always need a `userToken`, which your
          server [signs for the person](/docs/sdk/installation#user-signing).
        </DocsText>
        <CodeBlock code={SIGNED_IN} language="html" />
        <DocsText>
          Without `loginUrl`, people who want to vote are sent to your public
          portal. When somebody signs in or out without a page load, call
          `destroy()` and start the widget again.
        </DocsText>
      </DocsSection>
      <DocsSection id="api" page={PAGE}>
        <CodeBlock code={METHODS} language="ts" />
        <CallbackTable callbacks={CALLBACKS} />
      </DocsSection>
      <SurveySection />
      <ReactSection />
      <DocsSection id="limits" page={PAGE}>
        <DocsList
          items={[
            "A post needs a title and a few details. If it cannot be sent, the text stays and the reason shows.",
            "A picture that fails to upload can be sent again. The post itself is already saved.",
            "People add pictures themselves, from a file or the clipboard. The script never captures the page.",
            "The board lives in a closed shadow root. Your CSS does not reach it, and its CSS does not reach you.",
            "Changelog and feedback on one page: use attributes or `RefletFeedbackConfig` here, because the changelog script takes the name `window.Reflet`.",
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
