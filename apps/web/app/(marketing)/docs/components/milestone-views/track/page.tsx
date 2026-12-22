import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { TrackViewPreview } from "@/components/docs/registry/milestone-view-previews";
import { RegistryDocPage } from "@/components/docs/registry/registry-doc-page";

const PAGE = COMPONENT_PAGES.track;

export const metadata = docsMetadata(PAGE);

const IMPORT_CODE = `import {
  type Milestone,
  MilestoneTrackView,
} from "@/components/ui/milestone-track-view";`;

const USAGE = `const milestones: Milestone[] = [
  {
    id: "keyboard",
    name: "Keyboard navigation",
    emoji: "⌨️",
    colorHex: "#0b6e99",
    horizonLabel: "This month",
    horizonShort: "Now",
    targetDate: null,
    progress: { total: 8, completed: 4, inProgress: 2, percentage: 50 },
  },
];

export function Roadmap() {
  return <MilestoneTrackView milestones={milestones} />;
}`;

const FEATURES = [
  '`horizonShort` puts a milestone under Now (`"Now"`), Next Quarter (`"3mo"`) or 6 Months (`"6mo"`). Other values are left out.',
  "Inside a column, your order stays. `targetDate` does not move anything.",
  "The open milestone shows its name, and how many requests are done, under the track.",
] as const;

export default function TrackViewPage() {
  return (
    <RegistryDocPage
      features={FEATURES}
      importCode={IMPORT_CODE}
      page={PAGE}
      preview={<TrackViewPreview />}
      registryName="milestone-track-view"
      subcomponents={[
        {
          description:
            "The whole track. It remembers which milestone is open, and starts with `use client`.",
          name: "MilestoneTrackView",
          props: [
            {
              description:
                "What to draw. [The milestone shape](/docs/components/milestone-views#data) explains each field.",
              name: "milestones",
              required: true,
              type: "Milestone[]",
            },
            {
              description: "Added to the outer element.",
              name: "className",
              type: "string",
            },
          ],
        },
      ]}
      usageCode={USAGE}
    />
  );
}
