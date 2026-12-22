import type { ReportContextValue } from "@/features/feedback/request/agent/report-context-format";
import {
  describeViewport,
  reportContextSelections,
} from "@/features/feedback/request/agent/report-context-format";
import {
  languageLabel,
  pageLabel,
} from "@/features/inbox/lib/person/conversation-person";

export interface ReportFact {
  /** Set in the mono face: code people look up, never prose. */
  code?: { isError: boolean; lines: string[] };
  label: string;
  value: string;
}

/** "Europe/Paris" reads "Paris time". */
export const timeZoneLabel = (timezone: string | undefined): string | null => {
  const city = timezone?.split("/").at(-1)?.replaceAll("_", " ");
  return city ? `${city} time` : null;
};

/** "Safari 18.2 on macOS, 1440×900, French, Paris time". */
export const deviceText = (context: ReportContextValue): string | null => {
  const { browser, language, os, timezone } = context;
  const parts = [
    browser && os ? `${browser} on ${os}` : (browser ?? os),
    describeViewport(context),
    languageLabel(language),
    timeZoneLabel(timezone),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
};

type Selection = ReturnType<typeof reportContextSelections>[number];

const selectionFact = (selection: Selection, index: number): ReportFact => {
  const [component] = selection.componentStack;
  const place = [component, selection.sourceLocation].filter(Boolean);
  const where = selection.region ? `, in ${selection.region}` : "";
  const note = selection.comment ? `: “${selection.comment}”` : "";
  return {
    code: {
      isError: false,
      lines: [place.length > 0 ? place.join("  ") : selection.selector],
    },
    label: index === 0 ? "Pointed at" : "",
    value: `${selection.label}${where}${note}`,
  };
};

const countText = (count: number, noun: string): string =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

const consoleFact = ({
  consoleEvents = [],
}: ReportContextValue): ReportFact[] => {
  if (consoleEvents.length === 0) {
    return [];
  }
  const errors = consoleEvents.filter(({ level }) => level === "error").length;
  const warnings = consoleEvents.length - errors;
  const counts = [
    errors > 0 ? countText(errors, "error") : "",
    warnings > 0 ? countText(warnings, "warning") : "",
  ].filter(Boolean);
  return [
    {
      code: {
        isError: errors > 0,
        lines: consoleEvents.map(({ message }) => message),
      },
      label: "Console",
      value: counts.join(" and "),
    },
  ];
};

const plainFact = (label: string, value: string | null | undefined) =>
  value ? [{ label, value }] : [];

/** Where it happened, on what, what they pointed at and what the page logged. */
export const reportFacts = (
  context: ReportContextValue | undefined
): ReportFact[] => {
  if (!context) {
    return [];
  }
  return [
    ...plainFact("Page", pageLabel(context.url)),
    ...plainFact("Device", deviceText(context)),
    ...reportContextSelections(context).map(selectionFact),
    ...consoleFact(context),
    ...Object.entries(context.metadata ?? {}).map(([label, value]) => ({
      label,
      value,
    })),
  ];
};
