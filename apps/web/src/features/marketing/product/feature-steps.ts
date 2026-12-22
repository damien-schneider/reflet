import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import type { PageLinkTarget } from "@/features/marketing/page/page-link";

interface FeatureStep {
  /** Old addresses of this step. Other sites link to them. */
  aliases: readonly string[];
  body: string;
  id: string;
  /** What the step covers, for the index at the top. */
  index: string;
  link: PageLinkTarget;
  name: string;
  points: readonly string[];
  title: readonly string[];
}

const { free, pro } = PLAN_LIMITS;

const everyMinutes = (minutes: number) =>
  minutes === 1 ? "every minute" : `every ${minutes} minutes`;

export const FEATURE_STEPS = [
  {
    aliases: ["widget"],
    body: "A report button, a support chat, release notes and short surveys that look like your app.",
    id: "collect",
    index: "Widget, support and surveys",
    link: { href: "/docs/widget", label: "Choose a widget" },
    name: "Collect",
    points: [
      "A screenshot with every report, and drawing on React",
      "The page and the browser, plus console errors on React",
      "Support conversations that stay in your app",
      "One script tag per widget, or one React package",
    ],
    title: ["Feedback, right", "inside your product."],
  },
  {
    aliases: ["ai"],
    body: "Every new request gets its tags, spam waits for you, and the same thing asked twice is flagged before it piles up.",
    id: "sort",
    index: "AI triage and duplicates",
    link: { href: "/docs/using-reflet#review", label: "How review works" },
    name: "Sort",
    points: [
      "Suggestions show how sure they are",
      "Merge a duplicate, or say it is not one",
      "Hold posts for approval before they go public",
      "Sorted again when the author edits the request",
    ],
    title: ["AI does the sorting.", "You decide."],
  },
  {
    aliases: ["realtime"],
    body: "A public board where people vote and follow, and a roadmap that shows what is next and what shipped.",
    id: "plan",
    index: "Board, votes and roadmap",
    link: { href: "/docs/using-reflet#plan", label: "Plan your work" },
    name: "Plan",
    points: [
      "Votes and comments from your app or your board",
      "Stages with the names your team uses",
      "Your logo on Free, your colours and domain on Pro",
      "Every open screen updates live",
    ],
    title: ["Plan in the open."],
  },
  {
    aliases: ["github", "api"],
    body: "Link a request to an issue, or let Claude Code or Codex claim it from the terminal. Mention the request in the pull request, and merging it ships it.",
    id: "fix",
    index: "GitHub and coding agents",
    link: { href: "/docs/cli", label: "Set up the CLI" },
    name: "Fix",
    points: [
      "Create a GitHub issue from a request",
      "The agent reads the screenshot and the source line",
      "A claim holds a request for two hours, or while its pull request is open",
      "The agent says where the fix landed",
    ],
    title: ["Hand it to your", "coding agent."],
  },
  {
    aliases: [],
    body: "Publish a release and the requests it answers are marked shipped. The people who asked hear about it.",
    id: "tell",
    index: "Changelog and What’s New",
    link: { href: "/docs/using-reflet#releases", label: "Publish an update" },
    name: "Tell",
    points: [
      "Release notes drafted from your commits and pull requests",
      "What’s New inside your app",
      "Emails to subscribers and to the people who asked, on Pro",
      "Releases pushed to GitHub",
    ],
    title: ["Close the loop."],
  },
  {
    aliases: [],
    body: "Uptime monitors and a public status page, so a broken checkout doesn’t turn into fifty identical reports.",
    id: "status",
    index: "Uptime and incidents",
    link: { href: "/docs/using-reflet#status", label: "Report service status" },
    name: "Status",
    points: [
      `${free.maxMonitors} monitors on Free, ${pro.maxMonitors} on Pro`,
      `Checks ${everyMinutes(free.minCheckIntervalMinutes)}, or ${everyMinutes(pro.minCheckIntervalMinutes)} on Pro`,
      "An outage opens an incident by itself",
      "Planned maintenance, and email for subscribers",
    ],
    title: ["Say when", "something is down."],
  },
] as const satisfies readonly FeatureStep[];

export type FeatureStepId = (typeof FEATURE_STEPS)[number]["id"];
