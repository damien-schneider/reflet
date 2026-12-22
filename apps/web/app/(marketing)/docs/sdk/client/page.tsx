import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import {
  ERRORS,
  LIST_PARAMS,
  READING,
  READS,
  RESPONDING,
  SCREENSHOT,
  WRITES,
} from "./client-methods";

const PAGE = SDK_PAGES.client;

export const metadata = docsMetadata(PAGE);

function MethodTable({
  methods,
}: {
  methods: readonly (readonly [string, string])[];
}) {
  return (
    <ReferenceTable
      columns={[
        { kind: "name", label: "Method" },
        { kind: "text", label: "What you get" },
      ]}
      rows={methods.map(([name, description]) => ({
        cells: [name, description],
        key: name,
      }))}
    />
  );
}

function ReadSection() {
  return (
    <DocsSection id="reads" page={PAGE}>
      <MethodTable methods={READS} />
      <CodeBlock code={READING} language="ts" />
      <ReferenceTable
        columns={[
          { kind: "name", label: "Filter" },
          { kind: "code", label: "Type" },
          { kind: "text", label: "What it does" },
        ]}
        rows={LIST_PARAMS.map(([name, type, description]) => ({
          cells: [name, type, description],
          key: name,
        }))}
      />
      <DocsText>
        A public key reads what your public portal shows, whoever is signed in.
        While the portal is private, reading answers 403.
      </DocsText>
    </DocsSection>
  );
}

export default function SdkClientPage() {
  return (
    <DocsPage page={PAGE}>
      <ReadSection />
      <DocsSection id="writes" page={PAGE}>
        <MethodTable methods={WRITES} />
        <CodeBlock code={RESPONDING} language="ts" />
        <DocsText>
          All but `create` need a [signed
          user](/docs/sdk/installation#user-signing). `context` can carry the
          page, facts of your own and console errors. The client collects none
          of it by itself. The [feedback
          collector](/docs/widget/floating-feedback) does.
        </DocsText>
        <DocsText>
          Survey methods are on [their own
          page](/docs/sdk/surveys#javascript-client).
        </DocsText>
      </DocsSection>
      <DocsSection id="screenshots" page={PAGE}>
        <DocsText>
          Send the image to the address you get, then attach its id to a request
          that exists.
        </DocsText>
        <CodeBlock code={SCREENSHOT} language="ts" />
        <DocsText>
          `saveScreenshot` also takes `filename`, `width`, `height`, `pageUrl`,
          `annotations` and `annotatedStorageId`. Both calls answer 403 when
          your team turned screenshots off for the widget.
        </DocsText>
      </DocsSection>
      <DocsSection id="errors" page={PAGE}>
        <CodeBlock code={ERRORS} language="ts" />
        <DocsList
          items={[
            "Every failure is a `RefletError` with `status` and `message`. The message is written for people.",
            "400 is a `RefletValidationError`, 401 a `RefletAuthError` and 404 a `RefletNotFoundError`. A network failure has status 0.",
            "403 mostly means that your site is not on the key’s list, and 429 that the key used up its writes for this minute. [Every status](/docs/api#errors).",
            "Nothing is retried or cached. After a network failure, look before you create or comment again.",
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
