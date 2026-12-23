import { STATUS_DEFINITIONS } from "@reflet/backend/convex/organizations/status_definitions";

interface Station {
  copy: string;
  /** What the middle of the dial says while this station is picked. */
  figure: string;
  figureNote: string;
  name: string;
  time: string;
}

/** One invented report, told the way Reflet handles it. */
export const CIRCLE_STATIONS = [
  {
    copy: "A visitor marks the broken button on a screenshot. Reflet adds the page, the browser and the console errors.",
    figure: "9:41",
    figureNote: "a visitor hits a broken button",
    name: "Report",
    time: "9:41",
  },
  {
    copy: "Reflet suggests a tag and spots the same request asked before. Your team sets the priority.",
    figure: "9:41",
    figureNote: "tagged, and matched with one asked before",
    name: "Sort",
    time: "9:41",
  },
  {
    copy: `Your coding agent claims it for two hours, fixes it and opens the pull request. The merge moves it to ${STATUS_DEFINITIONS.completed.name}.`,
    figure: "10:31",
    figureNote: "the fix is merged",
    name: "Fix",
    time: "9:52 to 10:31",
  },
  {
    copy: "Publish v2.14, drafted from your commits. It names the request it answers, and on Pro its voters and followers get an email.",
    figure: "11:20",
    figureNote: "the people who asked know",
    name: "Tell",
    time: "11:20",
  },
] as const satisfies readonly Station[];

export type StationName = (typeof CIRCLE_STATIONS)[number]["name"];

export const CIRCLE_RESULT = {
  figure: "50 min",
  figureNote: "from the report to the merged fix",
} as const;
