import type { GroupItemCopy } from "@/features/marketing/page/group-item";

/** Reflet's own board, on Reflet. */
export const REFLET_BOARD_URL = "https://www.reflet.app/reflet";

const PLANNED = "Planned";

export const BUILD_ITEMS = [
  {
    id: "github",
    link: { href: "/docs/using-reflet#settings", label: "GitHub setup guide" },
    text: "Import issues as requests, open an issue from a request, and ship it when the pull request that mentions it merges. Releases sync both ways.",
    title: "GitHub",
  },
  {
    command: "npx reflet-cli agent install",
    id: "cli",
    link: { href: "/docs/cli", label: "CLI docs" },
    text: "Claude Code, Codex, Cursor or CI claim the next request, fix it and say where it landed.",
    title: "CLI for agents",
  },
  {
    id: "sdk",
    link: { href: "/docs/sdk", label: "SDK docs" },
    text: "A TypeScript SDK with useFeedbackList(), useVote() and useChangelog(), so feedback lives inside your app.",
    title: "SDK and React hooks",
  },
  {
    id: "widgets",
    link: { href: "/docs/widget", label: "Widget docs" },
    text: "Feedback, support chat and What’s New on any site, one script tag per widget.",
    title: "Embeddable widgets",
  },
  {
    id: "api",
    link: { href: "/docs/api", label: "API reference" },
    text: "Read and write requests, comments, releases and milestones with a secret key. Votes come from people your app signed in.",
    title: "REST API",
  },
  {
    id: "webhooks",
    link: { href: "/docs/api#webhooks", label: "Webhook docs" },
    text: "Signed payloads for new requests, stage changes and finished surveys. A failed delivery is tried twice more.",
    title: "Webhooks",
  },
] as const satisfies readonly GroupItemCopy[];

export const NOTIFY_ITEMS = [
  {
    id: "email",
    text: "New requests and a weekly digest for your team. On Pro, a release also emails the people who asked for what is in it.",
    title: "Email",
  },
  {
    id: "push",
    text: "Browser notifications for your team: new requests, comments, votes, support messages and incidents.",
    title: "Web push",
  },
  {
    id: "status-alerts",
    link: { href: "/docs/using-reflet#status", label: "Status docs" },
    text: "When a service goes down, the incident reaches Slack, Discord or any webhook you choose.",
    title: "Outage alerts",
  },
  {
    id: "rss",
    text: "Every public changelog has a feed, for readers and for the tools that follow one.",
    title: "Changelog RSS",
  },
] as const satisfies readonly GroupItemCopy[];

export const PLANNED_ITEMS = [
  {
    id: "slack",
    state: PLANNED,
    text: "A message when a request comes in, gets votes or changes stage. Outage alerts already reach Slack.",
    title: "Slack",
  },
  {
    id: "linear",
    state: PLANNED,
    text: "Linear issues created from requests, with the stage kept in sync both ways.",
    title: "Linear",
  },
  {
    id: "jira",
    state: PLANNED,
    text: "Requests pushed to Jira, with statuses kept in sync.",
    title: "Jira",
  },
  {
    id: "discord",
    state: PLANNED,
    text: "Notifications and slash commands for your community. Outage alerts already reach Discord.",
    title: "Discord",
  },
  {
    id: "zapier",
    state: PLANNED,
    text: "Triggers and actions for the other apps you use. Until then, webhooks carry the same events.",
    title: "Zapier",
  },
] as const satisfies readonly GroupItemCopy[];

export type BuildItemId = (typeof BUILD_ITEMS)[number]["id"];
export type NotifyItemId = (typeof NOTIFY_ITEMS)[number]["id"];
