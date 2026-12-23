import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import { MUTATION, MUTATIONS, PROVIDER, QUERIES, QUERY } from "./hook-examples";

const PAGE = SDK_PAGES.hooks;

export const metadata = docsMetadata(PAGE);

function HookTable({
  hooks,
}: {
  hooks: readonly (readonly [string, string])[];
}) {
  return (
    <ReferenceTable
      columns={[
        { kind: "name", label: "Hook" },
        { kind: "text", label: "What you get" },
      ]}
      rows={hooks.map(([name, description]) => ({
        cells: [name, description],
        key: name,
      }))}
    />
  );
}

export default function ReactHooksPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="provider" page={PAGE}>
        <CodeBlock code={PROVIDER} title="feedback-provider.tsx" />
        <DocsText>
          Get the token from your server, as in [Sign your
          users](/docs/sdk/installation#user-signing). The provider takes the
          same options as the client.
        </DocsText>
        <DocsList
          items={[
            "Pass a new `userToken` when it is refreshed, and leave it out after signing out.",
            "`useRefletClient()` returns the client, for a method that has no hook.",
            "`useRefletContext()` also returns `user`, `setUser` and `isReady`. `isReady` means the page is running, not that the key works.",
          ]}
        />
      </DocsSection>
      <DocsSection id="queries" page={PAGE}>
        <CodeBlock code={QUERY} />
        <HookTable hooks={QUERIES} />
        <DocsText>
          Each returns `data`, `isLoading`, `error` and `refetch()`, and runs
          again when its arguments change. If a refetch fails, the old data
          stays and `error` is set. Two components do not share data: there is
          no cache and no polling.
        </DocsText>
      </DocsSection>
      <DocsSection id="mutations" page={PAGE}>
        <DocsText>
          Votes, comments and following need a signed `userToken` in the
          provider. After a change, refetch what you show.
        </DocsText>
        <CodeBlock code={MUTATION} />
        <HookTable hooks={MUTATIONS} />
        <DocsText>
          `mutate` keeps the error and also throws it, so catch it. `reset()`
          clears `data` and `error`. The errors are the [same as in the
          client](/docs/sdk/client#errors).
        </DocsText>
      </DocsSection>
      <DocsSection id="components" page={PAGE}>
        <DocsList
          items={[
            "[`FeedbackButton` and `FeedbackDialog`](/docs/widget/feedback-widget#react): a small form.",
            "[`ChangelogWidget`](/docs/widget/changelog-widget#react): your releases in a card or a panel.",
            "[`RefletSurveys`](/docs/sdk/surveys): shows active surveys.",
            "[`RefletFeedback`](/docs/widget/floating-feedback), from `reflet-sdk/feedback`: reports with screenshots.",
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
