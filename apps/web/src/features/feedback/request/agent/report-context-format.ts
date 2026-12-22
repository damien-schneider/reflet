import type { Doc } from "@reflet/backend/convex/_generated/dataModel";

export type ReportContextValue = NonNullable<Doc<"feedback">["context"]>;

/** "Safari 18.2, macOS, Desktop". */
export function describeEnvironment(
  context: ReportContextValue
): string | null {
  const parts = [context.browser, context.os, context.device].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

export function describeViewport(context: ReportContextValue): string | null {
  const { viewport } = context;
  if (!viewport) {
    return null;
  }
  const ratio =
    viewport.devicePixelRatio && viewport.devicePixelRatio !== 1
      ? ` @${viewport.devicePixelRatio}x`
      : "";
  return `${viewport.width}×${viewport.height}${ratio}`;
}

const FENCE = /`{3,}/g;

function fenceSafe(value: string): string {
  return value.replace(FENCE, "`");
}

export type ElementSelectionValue = NonNullable<
  ReportContextValue["selections"]
>[number];

export function reportContextSelections(
  context: ReportContextValue
): ElementSelectionValue[] {
  return context.selections ?? [];
}

function formatSelection(selection: ElementSelectionValue) {
  const lines = [`- **Element:** ${selection.label}`];

  if (selection.comment) {
    lines.push(`- **Reporter note:** ${fenceSafe(selection.comment)}`);
  }
  if (selection.text) {
    lines.push(`- **Text:** ${fenceSafe(selection.text)}`);
  }

  const [component] = selection.componentStack;

  if (component) {
    lines.push(`- **Component:** \`<${component}>\``);
  }
  if (selection.region) {
    lines.push(`- **Region:** ${selection.region}`);
  }
  if (selection.sourceLocation) {
    lines.push(`- **Source:** \`${selection.sourceLocation}\``);
  }
  if (selection.componentStack.length > 1) {
    lines.push(
      `- **Component stack:** ${selection.componentStack.join(" › ")}`
    );
  }
  lines.push(`- **Selector:** \`${selection.selector}\``);
  lines.push(
    `- **Markup:**\n\n\`\`\`html\n${fenceSafe(selection.html)}\n\`\`\``
  );

  return lines;
}

function formatPlace(context: ReportContextValue): string[] {
  const facts = [
    { name: "URL", value: context.url },
    { name: "Page", value: context.pageTitle },
    { name: "Environment", value: describeEnvironment(context) },
    { name: "Viewport", value: describeViewport(context) },
    { name: "Language", value: context.language },
    { name: "Time zone", value: context.timezone },
  ];
  return facts.flatMap(({ name, value }) =>
    value ? [`- **${name}:** ${value}`] : []
  );
}

function formatConsole(context: ReportContextValue): string[] {
  const events = context.consoleEvents ?? [];
  if (events.length === 0) {
    return [];
  }
  const log = events
    .map(({ level, message }) => `[${level}] ${message}`)
    .join("\n");
  return [
    `- **Console (${events.length}):**\n\n\`\`\`\n${fenceSafe(log)}\n\`\`\``,
  ];
}

export function formatReportContext(context: ReportContextValue): string {
  return [
    ...formatPlace(context),
    ...reportContextSelections(context).flatMap(formatSelection),
    ...formatConsole(context),
    ...Object.entries(context.metadata ?? {}).map(
      ([key, value]) => `- **${key}:** ${value}`
    ),
  ].join("\n");
}
