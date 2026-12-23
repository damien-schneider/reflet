import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import {
  DocsSection,
  DocsSubsection,
} from "@/components/docs/page/docs-section";
import { DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";
import { COMMAND_GROUPS, VALUES_CODE } from "./cli-docs-data";

const PAGE = REFERENCE_PAGES.cli;

export function CommandsSection() {
  return (
    <DocsSection id="commands" page={PAGE}>
      <DocsText>
        Add `--help` after a name, like `reflet release --help`, to see every
        action and flag. Add `--json` for output a program can read. Without a
        terminal you always get JSON.
      </DocsText>
      <ReferenceTable
        columns={[
          { kind: "name", label: "Name" },
          { kind: "text", label: "Actions" },
          { kind: "text", label: "Good to know" },
        ]}
        rows={COMMAND_GROUPS.map(({ actions, description, resource }) => ({
          cells: [resource, actions, description],
          key: `${resource}-${actions}`,
        }))}
      />
      <DocsSubsection id="values" title="Values and long lists">
        <DocsText>
          Flags that are on or off take a value: `--public true`. Dates are ISO
          or milliseconds. Tags, members and stages are passed by id. Colors and
          stages are listed in the [API reference](/docs/api#admin-values).
        </DocsText>
        <CodeBlock code={VALUES_CODE} language="bash" />
        <DocsText>
          Lists of requests and releases return `items`, `total` and `hasMore`:
          raise `--offset` to get more. Survey responses return
          `continueCursor`: pass it as `--cursor` until `isDone`. What the CLI
          cannot do, the [API](/docs/api#admin-api) can.
        </DocsText>
      </DocsSubsection>
    </DocsSection>
  );
}
