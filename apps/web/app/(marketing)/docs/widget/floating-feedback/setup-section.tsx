import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import type { CodeOption } from "@/components/docs/code/code-choice";
import { CodeChoice } from "@/components/docs/code/code-choice";
import { InstallCommand } from "@/components/docs/code/install-command";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsText } from "@/components/docs/prose/docs-prose";
import {
  NEXT_LAYOUT,
  REACT_SHELL,
  SCRIPT_TAG,
  VITE_MAIN,
} from "./framework-code";

const PAGE = WIDGET_PAGES.feedbackCollector;

function Step({
  children,
  code,
  title,
}: {
  children: string;
  code: string;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <InstallCommand packages="reflet-sdk" />
      <DocsText>{children}</DocsText>
      <CodeBlock code={code} title={title} />
    </div>
  );
}

const FRAMEWORKS: readonly CodeOption[] = [
  {
    content: (
      <Step code={NEXT_LAYOUT} title="app/layout.tsx">
        Put your key in `.env.local` as `NEXT_PUBLIC_REFLET_PUBLIC_KEY`. The
        layout can stay a server component.
      </Step>
    ),
    label: "Next.js",
    value: "next",
  },
  {
    content: (
      <Step code={VITE_MAIN} title="src/main.tsx">
        Put your key in `.env` as `VITE_REFLET_PUBLIC_KEY`.
      </Step>
    ),
    label: "Vite",
    value: "vite",
  },
  {
    content: (
      <Step code={REACT_SHELL} title="app-shell.tsx">
        Add it once, in a component that every page goes through.
      </Step>
    ),
    label: "Another React app",
    value: "react",
  },
  {
    content: (
      <div className="flex flex-col gap-4">
        <DocsText>
          Without React, use the script. It opens the [feedback
          board](/docs/widget/feedback-widget) instead: people post and vote,
          and add pictures themselves.
        </DocsText>
        <CodeBlock
          code={SCRIPT_TAG}
          language="html"
          title="Before the closing body tag"
        />
      </div>
    ),
    label: "Any other site",
    value: "script",
  },
];

/** The same step for each framework. The reader's choice is remembered. */
export function SetupSection() {
  return (
    <DocsSection id="manual-setup" page={PAGE}>
      <CodeChoice
        legend="What is your app built with?"
        options={FRAMEWORKS}
        topic="framework"
      />
      <DocsText>
        You need no provider. Open your app, press Feedback and send a line. You
        find it in your requests, or under Review when Approve requests first is
        on.
      </DocsText>
    </DocsSection>
  );
}
