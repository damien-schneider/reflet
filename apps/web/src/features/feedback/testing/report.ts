import type { ReportContextValue } from "@/features/feedback/request/agent/report-context-format";
import { NOW } from "@/features/feedback/testing/requests";

/** What the widget sends along with "Export button does nothing on Safari". */
export const report = (
  change: Partial<ReportContextValue> = {}
): ReportContextValue => ({
  browser: "Safari 18.2",
  consoleEvents: [
    { level: "error", message: "TypeError: blob is null", timestamp: NOW },
    { level: "warn", message: "Slow frame", timestamp: NOW },
  ],
  device: "Desktop",
  language: "fr-FR",
  metadata: { plan: "Pro" },
  os: "macOS",
  selections: [
    {
      comment: "This one",
      componentStack: ["ExportButton", "Toolbar"],
      html: '<button class="export">Export</button>',
      label: "Export",
      rect: { height: 30, width: 80, x: 10, y: 10 },
      region: "Toolbar",
      selector: "main > button.export",
      sourceLocation: "src/export-button.tsx:12",
    },
  ],
  timezone: "Europe/Paris",
  url: "https://app.acme.example/exports",
  viewport: { devicePixelRatio: 2, height: 900, width: 1440 },
  ...change,
});
