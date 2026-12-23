import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";
import { ReferenceTable } from "@/components/docs/reference/reference-table";

const PAGE = COMPONENT_PAGES.theming;

export const metadata = docsMetadata(PAGE);

const TOKENS = [
  ["background, foreground, card", "The page, text and the card."],
  ["primary, primary-foreground", "Upvotes and the parts in progress."],
  ["destructive, destructive-foreground", "Downvotes."],
  [
    "secondary, muted, muted-foreground",
    "The track, progress bars and small print.",
  ],
  ["border, ring", "Dividers and the keyboard focus."],
  [
    "tag-<color>, tag-<color>-text",
    "Tag backgrounds and tag text. The registry adds these for light and dark.",
  ],
] as const;

const CSS = `:root {
  --tag-blue: oklch(0.58 0.07 240);
  --tag-blue-text: oklch(0.45 0.065 240);
}

.dark {
  --tag-blue: oklch(0.7 0.075 240);
  --tag-blue-text: oklch(0.8 0.07 240);
}`;

export default function ThemingPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="variables" page={PAGE}>
        <ReferenceTable
          columns={[
            { kind: "name", label: "CSS variable, without the --" },
            { kind: "text", label: "Where it shows" },
          ]}
          rows={TOKENS.map(([name, usage]) => ({
            cells: [name, usage],
            key: name,
          }))}
        />
        <DocsText>
          Tag colors are `blue`, `brown`, `green`, `orange`, `pink`, `purple`,
          `red`, `yellow`, `gray` and `default`. The last two use your muted
          tokens. Change a color by setting its variables.
        </DocsText>
        <CodeBlock
          code={CSS}
          copyLabel="Copy the tag colors"
          language="css"
          title="globals.css"
        />
        <DocsText>
          A milestone color is separate: `colorHex` takes six digits, such as
          `#0b6e99`, because the track adds its own transparency to it.
        </DocsText>
      </DocsSection>
      <DocsSection id="customizing" page={PAGE}>
        <DocsText>
          Use `className` for spacing, width and type on the parts that take it.
          To rename a button, turn voting off or change a heading level, edit
          the installed file. It is yours.
        </DocsText>
        <DocsText>
          `targetDate` and the horizon labels are shown as you write them.
          Format them first.
        </DocsText>
      </DocsSection>
      <DocsSection id="dark-mode" page={PAGE}>
        <DocsList
          items={[
            "Dark mode follows the theme of your app. The registry adds colors, not a switch.",
            "Check text, tags, milestone colors and focus rings on both grounds. A color prop does not promise contrast.",
            "Animations respect the reduced motion setting. Keep that when you edit them.",
            "Vote buttons have names and a pressed state for screen readers. Keep both if you change the icons, and never put a card inside another button.",
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
