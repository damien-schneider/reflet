import type { DocsPages } from "@/components/docs/catalogue/docs-page-entry";

export const START_PAGES = {
  overview: {
    href: "/docs",
    label: "Overview",
    sections: [
      { id: "guides", label: "Pick a guide" },
      {
        id: "keys",
        label: "Which key goes where",
        terms: "fb_pub_ fb_sec_ userToken public secret key",
      },
      { id: "self-host", label: "Run it yourself", terms: "self-hosting" },
    ],
    summary:
      "Collect a request, decide what to build, and tell people when it ships. Pick the guide for the task in front of you.",
    title: "Documentation",
  },
  usingReflet: {
    href: "/docs/using-reflet",
    label: "Using Reflet",
    sections: [
      { id: "first-feedback", label: "Get your first request" },
      {
        id: "review",
        label: "Triage requests",
        terms: "approve reject inbox duplicates merge priority tags assign",
      },
      {
        id: "plan",
        label: "Plan the roadmap",
        terms: "stage milestone board roadmap github issue pull request fixes",
      },
      {
        id: "releases",
        label: "Publish a release",
        terms: "changelog draft schedule email subscribers",
      },
      { id: "support", label: "Reply to people", terms: "inbox conversation" },
      { id: "surveys", label: "Ask a question", terms: "survey nps" },
      {
        id: "status",
        label: "Report your service status",
        terms: "monitor incident maintenance uptime alerts",
      },
      {
        id: "settings",
        label: "Manage the workspace",
        terms: "members invite domain billing keys github",
      },
    ],
    summary:
      "A workspace holds your requests, roadmap, releases and conversations. Start with one request, and add the rest when you need it.",
  },
  installWithAgent: {
    href: "/docs/install-with-agent",
    label: "Install with your agent",
    sections: [
      { id: "prompt", label: "Copy the prompt", terms: "claude cursor codex" },
      { id: "what-it-does", label: "What your agent will do" },
      { id: "check", label: "Check the result" },
      {
        id: "after",
        label: "Let an agent work the queue",
        terms: "reflet-cli skill loop queue",
      },
    ],
    summary:
      "One prompt for Claude Code, Cursor or any coding agent. It reads your codebase, adds the widget where it belongs, and signs users the way your app already does.",
  },
} as const satisfies DocsPages;
