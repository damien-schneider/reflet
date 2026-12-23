import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import {
  DocsSection,
  DocsSubsection,
} from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ADMIN_CALL, ADMIN_GROUPS, SURVEY_CALL } from "./admin-endpoints";
import { EndpointTable } from "./endpoint-table";

const PAGE = REFERENCE_PAGES.api;

function AdminValues() {
  return (
    <DocsSubsection id="admin-values" title="Values and side effects">
      <DocsList
        items={[
          "Dates are milliseconds since 1970. Colors are `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink` or `red`.",
          "`targetDate` and `deadline` are days, the same for everybody. Send midnight in UTC of that day, such as `Date.UTC(2027, 0, 8)`. Another time counts as the closest midnight in UTC.",
          "The horizon of a milestone is `now`, `next_month`, `next_quarter`, `half_year`, `next_year` or `future`.",
          "The queue holds `open`, `under_review` and `planned` requests that are approved or internal. Requests someone else holds are left out.",
          "A claim lasts two hours and moves the request to `in_progress`. When it ends, the stage stays.",
          "A new stage calls your [webhooks](/docs/webhooks), and can open or close the linked GitHub issue.",
          "Publishing a release can email the people who follow it.",
        ]}
      />
      <DocsText>
        Most changes return `&#123; success: true &#125;`. Creating or copying a
        survey returns its id as a JSON string. Duplicate, screenshot and survey
        deletions return `null`.
      </DocsText>
    </DocsSubsection>
  );
}

function SurveySchema() {
  return (
    <DocsSubsection id="admin-survey-schema" title="Create a survey">
      <CodeBlock code={SURVEY_CALL} language="bash" />
      <DocsList
        items={[
          "A question has a `type`, a `title`, and optional `description`, `required` (true by default), `config`, `logic` and `next`. Types are `nps`, `rating`, `text`, `single_choice`, `multiple_choice`, `boolean` and `statement`.",
          "`config` takes `choices`, `allowOther`, `minValue`, `maxValue`, `minLabel`, `maxLabel`, `ratingStyle`, `maxLength`, `placeholder`, `buttonLabel` and `buttonUrl`.",
          'To jump, point `next` or a rule at `{ kind: "question", questionIndex: 1 }` or `{ kind: "ending", endingId: "thanks" }`. A rule has `id`, `operator`, `target` and mostly a `value`. Operators are `equals`, `not_equals`, `greater_than`, `less_than`, `includes`, `answered` and `skipped`.',
          "`triggerConfig` takes `pageUrl`, `delayMs`, `eventName` and `sampleRate` from 0 to 100.",
          "`display` needs a `frequency`: `once`, `until_completed` or `recurring`. `position` is `bottom_right`, `bottom_left` or `center`.",
        ]}
      />
      <DocsText>
        After creation, edit the questions in the dashboard. [The surveys
        guide](/docs/sdk/surveys) shows how to draw one yourself.
      </DocsText>
    </DocsSubsection>
  );
}

export function AdminSection() {
  return (
    <DocsSection id="admin-api" page={PAGE}>
      <DocsText>
        These paths start with `/api/v1/admin` and need a secret key, which
        stands for the whole workspace and not for one person. A public key gets
        403. The [CLI](/docs/cli) calls the same endpoints.
      </DocsText>
      <CodeBlock code={ADMIN_CALL} language="bash" />
      {ADMIN_GROUPS.map(({ endpoints, title }) => (
        <DocsSubsection key={title} title={title}>
          <EndpointTable entries={endpoints} />
        </DocsSubsection>
      ))}
      <AdminValues />
      <SurveySchema />
    </DocsSection>
  );
}
