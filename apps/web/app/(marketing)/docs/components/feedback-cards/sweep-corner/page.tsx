import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { SWEEP_CORNER_CODE } from "@/components/docs/registry/feedback-card-codes";
import { SweepCornerPreview } from "@/components/docs/registry/feedback-card-previews";
import type { Subcomponent } from "@/components/docs/registry/registry-doc-page";
import { RegistryDocPage } from "@/components/docs/registry/registry-doc-page";
import { voteRootProps } from "@/components/docs/registry/vote-root-props";

const PAGE = COMPONENT_PAGES.feedbackCard;

export const metadata = docsMetadata(PAGE);

const IMPORT_CODE = `import {
  SweepCorner,
  SweepCornerBadge,
  SweepCornerCard,
  SweepCornerContent,
  SweepCornerFooter,
  SweepCornerTag,
  SweepCornerTags,
  SweepCornerTitle,
} from "@/components/ui/feedback-sweep-corner";`;

const FEATURES = [
  "The corner shows votes for minus votes against. The footer shows both, and the share of votes for: 50% while there are none.",
  "`onClick` on the title makes the whole card a button. Keep other controls out of its way, and never wrap the card in a button of your own.",
] as const;

const SUBCOMPONENTS: readonly Subcomponent[] = [
  {
    description:
      "Holds the votes. Every other part has to be inside it. Takes `children` and `className`.",
    name: "SweepCorner",
    props: voteRootProps({
      description:
        "Called after a vote changes, while the card keeps its own state.",
      name: "onVoteChange",
      type: '(voteType: "upvote" | "downvote" | null) => void',
    }),
  },
  {
    description: "The card itself. Takes `children` and `className`.",
    name: "SweepCornerCard",
  },
  {
    description:
      "The text, with room kept for the corner. Takes `children` and `className`.",
    name: "SweepCornerContent",
  },
  {
    description:
      "An `h3`. Change the level in the installed file if your page needs another.",
    name: "SweepCornerTitle",
    props: [
      {
        description:
          "Makes the card a button. Without it the title is only text.",
        name: "onClick",
        type: "() => void",
      },
    ],
  },
  {
    description: "A row of tags that wraps. Takes `children` and `className`.",
    name: "SweepCornerTags",
  },
  {
    description: "One tag. Takes `children` and `className`.",
    name: "SweepCornerTag",
    props: [
      {
        description:
          "`blue`, `brown`, `green`, `orange`, `pink`, `purple`, `red` or `yellow`. Anything else is neutral.",
        name: "color",
        required: true,
        type: "string",
      },
    ],
  },
  {
    description: "The two vote buttons and the count. Takes no props.",
    name: "SweepCornerBadge",
  },
  {
    description: "Votes, comments and age. Takes `className`.",
    name: "SweepCornerFooter",
    props: [
      {
        description: "How many comments to show. It is not a link.",
        name: "comments",
        required: true,
        type: "number",
      },
      {
        description: "The age as text, for example `3 days ago`.",
        name: "time",
        required: true,
        type: "string",
      },
    ],
  },
];

export default function SweepCornerPage() {
  return (
    <RegistryDocPage
      features={FEATURES}
      importCode={IMPORT_CODE}
      page={PAGE}
      preview={<SweepCornerPreview />}
      registryName="feedback-sweep-corner"
      subcomponents={SUBCOMPONENTS}
      usageCode={SWEEP_CORNER_CODE}
    />
  );
}
