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
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  ENVELOPE,
  VERIFY,
  WEBHOOK_EVENTS,
  WEBHOOK_HEADERS,
} from "./webhook-examples";

const PAGE = REFERENCE_PAGES.webhooks;

export const metadata = docsMetadata(PAGE);

function PayloadSection() {
  return (
    <DocsSection id="webhook-request" page={PAGE}>
      <DocsText>
        A `POST` with a JSON body and these headers. The signature covers the
        exact bytes of the body.
      </DocsText>
      <ReferenceTable
        columns={[
          { kind: "name", label: "Header" },
          { kind: "text", label: "Value" },
        ]}
        rows={WEBHOOK_HEADERS}
      />
      <CodeBlock
        code={ENVELOPE}
        language="json"
        title="feedback.status_changed, with fewer fields than the real one"
      />
      <DocsList
        items={[
          "Request events carry `data.feedback`, the same shape a secret key reads from `GET /feedback/item`: private context, GitHub fields and the author's email when there is one.",
          "`survey.response.completed` carries `data.survey` and `data.response`, with one entry in `answers` per answered question.",
          "Optional fields may be missing. Your logs of these calls hold private data.",
        ]}
      />
    </DocsSection>
  );
}

export default function WebhooksPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="create" page={PAGE}>
        <DocsText>
          Open Developers, Webhooks and add an address. It has to be reachable
          from the internet over HTTP or HTTPS. Owners and admins can do this,
          on every plan.
        </DocsText>
        <DocsText>
          Copy the signing secret when you create the webhook. It is shown once,
          and it is not one of your API keys. Then send a test event and look at
          the answer on the same page.
        </DocsText>
      </DocsSection>
      <DocsSection id="events" page={PAGE}>
        <ReferenceTable
          columns={[
            { kind: "name", label: "Event" },
            { kind: "text", label: "Sent when" },
          ]}
          rows={WEBHOOK_EVENTS}
        />
        <DocsText>
          Only approved requests are sent. One that waits for triage, was
          rejected or is internal stays in Reflet. The test button sends an
          event named `ping`.
        </DocsText>
      </DocsSection>
      <PayloadSection />
      <DocsSection id="webhook-verify" page={PAGE}>
        <CodeBlock code={VERIFY} language="ts" title="verify-reflet.ts" />
        <DocsList
          items={[
            "Check the signature before you parse the body, and refuse the call when it does not match.",
            "Nothing in the signature expires. Store each `X-Reflet-Delivery` you handled and skip repeats.",
            "Answer with a 2xx within 10 seconds, and do longer work afterwards.",
            "Events can arrive out of order, and they do not carry the previous stage.",
          ]}
        />
      </DocsSection>
      <DocsSection id="retries" page={PAGE}>
        <DocsText>
          Any answer outside 2xx, a network failure or 10 seconds of silence
          counts as failed. Reflet tries twice more: after 1 minute, then after
          10 minutes. Redirects are not followed, and private network addresses
          are refused.
        </DocsText>
        <DocsText>
          The data is read again for each try. A retry keeps its delivery id,
          but it can carry newer data and another signature.
        </DocsText>
        <DocsNote>
          After 20 failed tries in a row the webhook turns itself off. Fix your
          server, then turn it on again in Developers, Webhooks. Events from the
          meantime are not sent again.
        </DocsNote>
      </DocsSection>
    </DocsPage>
  );
}
