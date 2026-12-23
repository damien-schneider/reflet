import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ComponentPreview } from "@/components/docs/registry/component-preview";
import { TrackViewPreview } from "@/components/docs/registry/milestone-view-previews";

const PAGE = COMPONENT_PAGES.milestones;

export const metadata = docsMetadata(PAGE);

const SHAPE = `interface Milestone {
  id: string;
  name: string;
  emoji: string;
  colorHex: string;
  horizonLabel: string;
  horizonShort: string;
  targetDate: string | null;
  progress: {
    total: number;
    completed: number;
    inProgress: number;
    percentage: number;
  };
}`;

export default function MilestoneViewsPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="preview" page={PAGE}>
        <ComponentPreview>
          <TrackViewPreview />
        </ComponentPreview>
        <DocsText>
          [Install the track and see its
          props](/docs/components/milestone-views/track).
        </DocsText>
      </DocsSection>
      <DocsSection id="data" page={PAGE}>
        <CodeBlock
          code={SHAPE}
          copyLabel="Copy the milestone type"
          language="ts"
        />
        <DocsText>
          The installed file exports `Milestone` and `MilestoneTrackViewProps`.
          Milestones from the API have other fields, so map them to this shape
          and format dates and labels on the way.
        </DocsText>
        <DocsList
          items={[
            "Keep each `id` unique and stable.",
            '`horizonShort` decides the column: `"Now"`, `"3mo"` or `"6mo"`. A milestone with another value is left out.',
            "`percentage` goes from 0 to 100, and `completed` plus `inProgress` never exceed `total`. The component does not check this.",
          ]}
        />
      </DocsSection>
      <DocsSection id="limits" page={PAGE}>
        <DocsList
          items={[
            "One milestone is open at a time. Press it again to close it. The choice stays inside the component.",
            "The rows are real buttons, with an expanded state for screen readers and a visible focus.",
            "An empty list draws an empty track. Add your own loading, empty and error states around it.",
          ]}
        />
        <DocsText>
          To plan milestones in Reflet itself, read [Plan the
          roadmap](/docs/using-reflet#plan).
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
