export interface ReportTarget {
  /**
   * Where it is on the screenshot. Written out so Tailwind finds it. A small
   * screen shows the right side only: what is cut off there is hidden, so
   * nobody tabs to a button they cannot see.
   */
  area: string;
  component: string;
  /** Middle and half size of the drawn circle, in screenshot pixels. */
  mark: { height: number; width: number; x: number; y: number };
  name: string;
  source: string;
}

export const SCREENSHOT = {
  alt: "Acme Books, an example app: a report named Revenue by customer, with a March 2026 picker, an Export button and a table of invoices.",
  height: 1019,
  src: "/marketing/acme-reports.webp",
  width: 2200,
} as const;

/** The space hotspots and circles are measured in. */
export const SCREENSHOT_VIEW_BOX = "0 0 1100 510";

export const REPORT_TARGETS = [
  {
    area: "left-[88.6%] top-[15.6%] h-[7.6%] w-[8.4%]",
    component: "ExportMenu",
    mark: { height: 35, width: 67, x: 1021, y: 99 },
    name: "The Export button",
    source: "src/reports/ExportMenu.tsx:48",
  },
  {
    area: "left-[76.2%] top-[15.6%] h-[7.6%] w-[12.2%]",
    component: "MonthPicker",
    mark: { height: 34, width: 84, x: 905, y: 99 },
    name: "The month picker",
    source: "src/reports/MonthPicker.tsx:21",
  },
  {
    area: "left-[22.4%] top-[14.6%] h-[10%] w-[22%] max-sm:hidden",
    component: "ReportHeader",
    mark: { height: 38, width: 134, x: 364, y: 100 },
    name: "The report title",
    source: "src/reports/ReportHeader.tsx:12",
  },
  {
    area: "left-[71.4%] top-[51%] h-[7%] w-[6%]",
    component: "InvoiceState",
    mark: { height: 24, width: 46, x: 816, y: 278 },
    name: "The Overdue label",
    source: "src/invoices/InvoiceState.tsx:9",
  },
  {
    area: "left-[1.2%] top-[18%] h-[6.6%] w-[17%] max-md:hidden",
    component: "SideNav",
    mark: { height: 27, width: 104, x: 106, y: 109 },
    name: "The Reports link",
    source: "src/shell/SideNav.tsx:33",
  },
] as const satisfies readonly ReportTarget[];
