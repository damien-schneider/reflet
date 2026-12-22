import { CommandRow } from "@/components/developer/command-row";
import { COMPONENT_PAGES } from "@/components/docs/catalogue/component-pages";
import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { CodeBlock } from "@/components/docs/code/code-block";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";

const PAGE = COMPONENT_PAGES.installation;

export const metadata = docsMetadata(PAGE);

const USAGE = `"use client";

import {
  SweepCorner,
  SweepCornerBadge,
  SweepCornerCard,
  SweepCornerContent,
  SweepCornerTitle,
} from "@/components/ui/feedback-sweep-corner";

export function FeedbackCard() {
  return (
    <SweepCorner defaultUpvotes={12}>
      <SweepCornerCard>
        <SweepCornerContent>
          <SweepCornerTitle>Add keyboard shortcuts</SweepCornerTitle>
        </SweepCornerContent>
      </SweepCornerCard>
      <SweepCornerBadge />
    </SweepCorner>
  );
}`;

export default function InstallationPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="prerequisites" page={PAGE}>
        <DocsList
          items={[
            "A React app with [shadcn/ui set up](https://ui.shadcn.com/docs/installation), Tailwind CSS v4 and theme tokens.",
            "An `@/lib/utils` file that exports `cn`. The registry installs `clsx` and `tailwind-merge`, but not that file.",
            "Nothing else. The components start with `use client`, so you can render them from a server component.",
          ]}
        />
      </DocsSection>
      <DocsSection id="install" page={PAGE}>
        <CommandRow command="npx shadcn add https://www.reflet.app/r/feedback-sweep-corner.json" />
        <CodeBlock code={USAGE} title="feedback-card.tsx" />
        <DocsText>
          The command writes `components/ui/feedback-sweep-corner.tsx`, adds the
          tag colors for light and dark, and installs `motion`,
          `@phosphor-icons/react`, `clsx` and `tailwind-merge`. For the
          milestone track, use `milestone-track-view` in the address instead.
        </DocsText>
        <DocsText>
          If the card has no styles, Tailwind does not scan the new file or your
          theme has no tokens yet. See [theming](/docs/components/theming). If
          `cn` is not found, check the alias of your utils file.
        </DocsText>
      </DocsSection>
      <DocsSection id="reflet-data" page={PAGE}>
        <DocsText>
          These components draw what you pass them. Loading, saving and errors
          are up to your app. To show requests from Reflet, use the [React
          hooks](/docs/sdk/react-hooks) or your own server.
        </DocsText>
        <DocsList
          items={[
            "`defaultUpvotes` and `defaultDownvotes` start the count. The card then keeps its own state, and `onVoteChange` tells you what changed.",
            "`upvotes`, `downvotes`, `voteType` and `onVote` hand the state to you. `onVote` gets the direction, and your handler updates the three props.",
            "The same vote twice takes it back. The other direction switches it. The [vote method](/docs/sdk/client#writes) of the client works the same way, for signed-in people.",
          ]}
        />
      </DocsSection>
    </DocsPage>
  );
}
