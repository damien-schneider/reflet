import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";
import { BASE_URL } from "@/lib/seo-config";

export type EmbedTarget = "react" | "script";

export const EMBED_TARGETS = [
  { label: "a React app", value: "react" },
  { label: "any other site", value: "script" },
] as const satisfies readonly { label: string; value: EmbedTarget }[];

/** The attributes the script reads. The preview uses the same ones. */
export const scriptAttributes = (
  { mode, position, primaryColor, theme }: WidgetLook,
  publicKey: string
): Record<`data-${string}`, string> => ({
  "data-public-key": publicKey,
  "data-mode": mode,
  "data-theme": theme,
  "data-color": primaryColor,
  ...(mode === "card" ? { "data-position": position } : {}),
  // Without it the window only opens from code.
  ...(mode === "popup" ? { "data-auto-open": "true" } : {}),
});

export const scriptTag = (look: WidgetLook, publicKey: string): string =>
  [
    "<script",
    `  src="${BASE_URL}/widget/reflet-changelog.v1.js"`,
    ...Object.entries(scriptAttributes(look, publicKey)).map(
      ([name, value]) => `  ${name}="${value}"`
    ),
    "></script>",
  ].join("\n");

const reactProps = (
  { mode, position, primaryColor, theme }: WidgetLook,
  publicKey: string
): string[] => [
  `publicKey="${publicKey}"`,
  `mode="${mode}"`,
  `theme="${theme}"`,
  `primaryColor="${primaryColor}"`,
  ...(mode === "card" ? [`position="${position}"`] : []),
  ...(mode === "popup" ? ["autoOpenForNew"] : []),
];

export const reactCode = (look: WidgetLook, publicKey: string): string =>
  `"use client";

import { ChangelogWidget } from "reflet-sdk/react";

export function WhatsNew() {
  return (
    <ChangelogWidget
      ${reactProps(look, publicKey).join("\n      ")}
    />
  );
}`;

/** For the Button look: any element with the attribute opens the releases. */
export const buttonCode = (target: EmbedTarget): string =>
  target === "react"
    ? `<button type="button" data-reflet-changelog>
  What’s new <span data-reflet-changelog-badge />
</button>`
    : `<button type="button" data-reflet-changelog>
  What’s new <span data-reflet-changelog-badge></span>
</button>`;

const buttonStep = (look: WidgetLook): string =>
  look.mode === "trigger"
    ? `
3. Put this button where people look for news, for example in the navigation. It has to be on the page before the widget starts.

\`\`\`tsx
${buttonCode("react")}
\`\`\`
`
    : "";

/** The same look, for a coding agent that knows the project. */
export const embedPrompt = (look: WidgetLook, publicKey: string): string =>
  `Add the Reflet "What’s new" widget to this project. It shows our published releases to the people who use our product.

1. Find out whether this is a React project (Next.js, Vite or another).

2. In a React project, install \`reflet-sdk\` with the package manager this project uses, and mount this component once, in the layout every page renders through:

\`\`\`tsx
${reactCode(look, publicKey)}
\`\`\`

In any other project, put this tag in the HTML of every page, before \`</body>\`:

\`\`\`html
${scriptTag(look, publicKey)}
\`\`\`
${buttonStep(look)}
Keep every value above as it is. The key is public, so it may be in the code. Do not add a content wrapper or styles of your own. If the project has a Content Security Policy, allow scripts from ${BASE_URL}.

When you are done, tell me which files changed and how I can see the widget.`;
