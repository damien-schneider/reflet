import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { EndpointTable } from "./endpoint-table";
import {
  COMMENT_CALL,
  CREATE_CALL,
  LIST_CALL,
  READ_ENDPOINTS,
  SCREENSHOT_CALLS,
  SURVEY_CALLS,
  SURVEY_ENDPOINTS,
  WIDGET_CONFIG,
  WRITE_ENDPOINTS,
} from "./public-endpoints";

const PAGE = REFERENCE_PAGES.api;

export function WidgetConfigSection() {
  return (
    <DocsSection id="widget-config" page={PAGE}>
      <DocsText>
        `GET /widget/config` returns what your team set in Settings, Widgets. It
        answers a public key for private workspaces too. Our widgets read it on
        every page, so a change needs no deploy.
      </DocsText>
      <CodeBlock code={WIDGET_CONFIG} language="json" title="Response" />
      <DocsList
        items={[
          '`position` is `bottom-right` or `bottom-left`. `launcher` is `icon_text`, `icon`, `text` or `hidden`. A `label` of `null` means the word "Feedback" in the visitor\'s language.',
          'With `whoCanPost` set to `"signed"`, `POST /feedback/create` answers 401 unless the call has a signed `X-User-Token`.',
          "With `allowScreenshots` off, both screenshot endpoints answer 403.",
          "A secret key is never held back by these settings.",
        ]}
      />
    </DocsSection>
  );
}

export function ReadSection() {
  return (
    <DocsSection id="read-feedback" page={PAGE}>
      <EndpointTable entries={READ_ENDPOINTS} />
      <CodeBlock code={LIST_CALL} language="bash" />
      <DocsList
        items={[
          "A page holds 50 requests, at most 100. While `hasMore` is true, add the number of items you got to `offset`.",
          "Pinned requests come first. Then `sortBy`: `votes` (default), `newest`, `oldest` or `comments`.",
          "`status` is one of `open`, `under_review`, `planned`, `in_progress`, `completed` and `closed`. `statusId` picks a stage of your own.",
          "`search` looks in titles and descriptions. Filters add up, and a value we do not know is ignored.",
          "A public key never sees requests that wait for triage, are internal, deleted or merged. A secret key also gets waiting and internal ones, with private context, GitHub links and the author’s email.",
        ]}
      />
      <DocsText>
        Release notes are also an RSS feed: `GET /rss/&lt;workspace slug&gt;` on
        the same host, with no key and outside `/api/v1`. It holds the last 50
        and answers 404 for a private workspace.
      </DocsText>
    </DocsSection>
  );
}

export function WriteSection() {
  return (
    <DocsSection id="write-feedback" page={PAGE}>
      <EndpointTable entries={WRITE_ENDPOINTS} />
      <CodeBlock code={CREATE_CALL} language="bash" title="Post a request" />
      <CodeBlock
        code={COMMENT_CALL}
        language="bash"
        title="Comment as a signed person"
      />
      <DocsList
        items={[
          "A new request waits for triage. Do not tell people it is public yet.",
          "Its author votes for it and follows it from the start, when we know who that is.",
          "`context` is private to the workspace. It takes `url`, `pageTitle`, `browser`, `os`, `device`, `language`, `timezone`, `referrer`, `userAgent`, `screen`, `viewport`, text `metadata`, up to 30 `consoleEvents` and 10 `selections`. Values that are too long are refused.",
          "Voting, commenting and following work on public requests of a public workspace. A secret key lifts that, and still needs the signed person.",
        ]}
      />
    </DocsSection>
  );
}

export function ScreenshotSection() {
  return (
    <DocsSection id="screenshots" page={PAGE}>
      <DocsText>
        Ask for an address, send the image there, then attach it to the request.
      </DocsText>
      <CodeBlock code={SCREENSHOT_CALLS} language="bash" />
      <DocsList
        items={[
          "PNG, JPEG, WebP, GIF or AVIF, up to 10 MB. The address works for 30 minutes.",
          "A public key can attach 10 images in the 30 minutes after a request was created, for the same person who created it. Send the same `X-User-Token` when there was one.",
          "`annotations` takes up to 50 shapes: `rectangle`, `arrow`, `text`, `blur`, `pen`, `highlight` or `spotlight`. Upload a drawn copy and pass it as `annotatedStorageId` to show that one first.",
          "The original stays stored next to the drawn copy. Blur does not remove what is under it, so do not upload what nobody should see.",
        ]}
      />
    </DocsSection>
  );
}

export function SurveySection() {
  return (
    <DocsSection id="surveys" page={PAGE}>
      <EndpointTable entries={SURVEY_ENDPOINTS} />
      <CodeBlock code={SURVEY_CALLS} language="bash" />
      <DocsList
        items={[
          "Keep one `respondentId` per person, or send their token. Without either, how often a survey shows is not limited.",
          "A response id is the only thing that protects a response. Do not share it.",
          "Answers must fit the question. An invalid one, or a required one left out, returns 400.",
          "An unfinished response closes after 24 hours.",
        ]}
      />
      <DocsText>
        When to show a survey, and which question comes next, is up to your
        code. [The surveys guide](/docs/sdk/surveys) has both.
      </DocsText>
    </DocsSection>
  );
}
