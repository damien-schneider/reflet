import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  CALLBACK_ROWS,
  CARD_CODE,
  CLIENT_CODE,
  CLIENT_ROWS,
  MOUNT_CODE,
  PREVIEW_CODE,
  SESSION_ROWS,
  SIGNALS_CODE,
  TRIGGER_ROWS,
} from "./survey-docs-data";

const PAGE = SDK_PAGES.surveys;

export const metadata = docsMetadata(PAGE);

interface NameTableProps {
  label: string;
  meaning: string;
  rows: readonly (readonly [string, string])[];
}

function NameTable({ label, meaning, rows }: NameTableProps) {
  return (
    <ReferenceTable
      columns={[
        { kind: "name", label },
        { kind: "text", label: meaning },
      ]}
      rows={rows.map(([name, description]) => ({
        cells: [name, description],
        key: name,
      }))}
    />
  );
}

function SetupSection() {
  return (
    <DocsSection id="setup" page={PAGE}>
      <DocsText>
        Put a survey live in Reflet, then render `RefletSurveys` once in your
        app. It shows one card at a time, in the corner you chose for the
        survey.
      </DocsText>
      <CodeBlock code={MOUNT_CODE} />
      <DocsText>
        `theme` is `auto`, `light` or `dark`, and `primaryColor` replaces the
        color of your workspace. Set `enabled` to `false` to show nothing. These
        props tell you what happens:
      </DocsText>
      <NameTable label="Callback" meaning="What you get" rows={CALLBACK_ROWS} />
      <DocsText>
        Without React, the [feedback board
        script](/docs/widget/feedback-widget#surveys) shows surveys too. If the
        surveys cannot be loaded, none opens and nothing breaks.
      </DocsText>
    </DocsSection>
  );
}

function TargetingSection() {
  return (
    <DocsSection id="targeting" page={PAGE}>
      <DocsList
        items={[
          "Reflet checks that the survey is live, its dates, its limit of responses, how often this person saw it, and the share of people you picked.",
          "`once` never shows it again after it was started. `until_completed` shows it again after the pause you set, until it is finished. `recurring` shows it again after every pause.",
          "People without a token get a random id in the browser, `reflet:respondent-id`. A [signed user](/docs/sdk/installation#user-signing) is the same person on every device.",
          "A page pattern can use `*`, and several can be separated by commas: `/checkout/*` or `app.example.com/*`. What follows `?` is not compared.",
          "The address of the page is stored with the response. Keep secrets out of it.",
        ]}
      />
    </DocsSection>
  );
}

function CustomSection() {
  return (
    <DocsSection id="custom-ui" page={PAGE}>
      <DocsText>
        `reflet-sdk/surveys` draws a survey where you want it and leaves the
        rest to you. `useSurveySession` keeps the answers, follows the path and
        saves. Pass it a survey from the API, and keep the same object between
        renders: a new one starts a new response.
      </DocsText>
      <CodeBlock code={CARD_CODE} title="inline-survey.tsx" />
      <DocsText>
        `variant` is `inline`, `floating` or `page`. To try a survey without
        saving anything, use the preview transport:
      </DocsText>
      <CodeBlock code={PREVIEW_CODE} title="survey-preview.tsx" />
      <DocsText>
        For a design of your own, draw what the session holds:
      </DocsText>
      <NameTable
        label="On the session"
        meaning="What it does"
        rows={SESSION_ROWS}
      />
      <DocsText>
        The snapshot has `question`, `answers`, `ending`, `progress` from 0 to
        1, `canGoBack`, `isLastStep`, `isSubmitting`, `error` and `phase`. The
        phase is `starting`, `start_failed`, `question`, `ending` or
        `dismissed`. Outside React, `SurveySession` does the same.
      </DocsText>
    </DocsSection>
  );
}

export default function SdkSurveysPage() {
  return (
    <DocsPage page={PAGE}>
      <SetupSection />
      <DocsSection id="triggers" page={PAGE}>
        <DocsText>
          You choose the trigger in the survey. Two of them need a line of code.
        </DocsText>
        <NameTable label="Trigger" meaning="Opens when" rows={TRIGGER_ROWS} />
        <CodeBlock code={SIGNALS_CODE} />
        <DocsText>
          `useRefletSurveys` works next to `RefletSurveys`, inside the same
          provider. `showSurvey` still respects the dates, the frequency and the
          share of people.
        </DocsText>
      </DocsSection>
      <TargetingSection />
      <CustomSection />
      <DocsSection id="javascript-client" page={PAGE}>
        <CodeBlock code={CLIENT_CODE} language="ts" />
        <NameTable label="Method" meaning="What you get" rows={CLIENT_ROWS} />
        <DocsText>
          These calls only save. They do not pick the next question. If you draw
          a whole survey, `SurveySession` follows the rules for you.
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
