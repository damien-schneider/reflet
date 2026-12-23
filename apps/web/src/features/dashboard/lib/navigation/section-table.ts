import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import type { PagePath } from "@/features/dashboard/lib/navigation/page-names";

/** Each section is drawn with the product icon of the same name. */
export type SectionId = Extract<
  ProductIconName,
  | "changelog"
  | "developers"
  | "feedback"
  | "inbox"
  | "roadmap"
  | "settings"
  | "status"
  | "surveys"
>;

/** The order of the work: hear people, decide, tell them. */
export type SectionGroup = "decide" | "hear" | "manage" | "tell";

export interface PageEntry {
  adminOnly?: boolean;
  description: string;
  /** Other words people type when they look for this page. */
  keywords: readonly string[];
  /** Below the address of the workspace. PAGE_NAMES knows what it is called. */
  path: PagePath;
  /** Pages under another path that belong to this one. */
  prefix?: string;
}

export interface SectionEntry {
  adminOnly?: boolean;
  /** The key that follows G. */
  goKey: string;
  group: SectionGroup;
  id: SectionId;
  label: string;
  /** The first page a person may see is where the section opens. */
  pages: readonly PageEntry[];
}

const INBOX: SectionEntry = {
  adminOnly: true,
  goKey: "i",
  group: "hear",
  id: "inbox",
  label: "Inbox",
  pages: [
    {
      description: "Conversations with customers",
      keywords: ["messages", "support", "chat", "conversations", "tickets"],
      path: "/inbox",
    },
  ],
};

const FEEDBACK: SectionEntry = {
  goKey: "f",
  group: "hear",
  id: "feedback",
  label: "Feedback",
  pages: [
    {
      description: "What people ask for",
      keywords: ["requests", "posts", "ideas", "suggestions", "bugs", "votes"],
      path: "",
      prefix: "/feedback",
    },
    {
      adminOnly: true,
      description: "Requests that wait for a decision before others see them",
      keywords: ["review", "approve", "moderation", "pending"],
      path: "/feedback/review",
    },
    {
      description: "Requests that may ask for the same thing",
      keywords: ["duplicates", "compare", "merge", "same", "similar"],
      path: "/feedback/duplicates",
    },
    {
      adminOnly: true,
      description: "Restore requests you deleted",
      keywords: ["deleted", "restore", "bin", "recover"],
      path: "/trash",
    },
  ],
};

const SURVEYS: SectionEntry = {
  goKey: "u",
  group: "hear",
  id: "surveys",
  label: "Surveys",
  pages: [
    {
      description: "Questions you ask inside your app",
      keywords: ["nps", "questions", "responses", "polls"],
      path: "/surveys",
    },
  ],
};

const ROADMAP: SectionEntry = {
  goKey: "r",
  group: "decide",
  id: "roadmap",
  label: "Roadmap",
  pages: [
    {
      description: "What you review, plan and build",
      keywords: ["board", "stages", "planned", "in progress", "milestones"],
      path: "/roadmap",
    },
  ],
};

const CHANGELOG: SectionEntry = {
  goKey: "c",
  group: "tell",
  id: "changelog",
  label: "Changelog",
  pages: [
    {
      description: "Releases, drafts and what is scheduled",
      keywords: ["releases", "updates", "announcements", "drafts", "notes"],
      path: "/changelog",
    },
    {
      adminOnly: true,
      description: "Who opened your release emails",
      keywords: ["email", "analytics", "opens", "subscribers"],
      path: "/changelog/email-analytics",
    },
  ],
};

const STATUS: SectionEntry = {
  goKey: "s",
  group: "tell",
  id: "status",
  label: "Status",
  pages: [
    {
      description: "Monitors, incidents and maintenance",
      keywords: ["uptime", "monitors", "health", "incidents", "outage"],
      path: "/status",
    },
  ],
};

const DEVELOPERS: SectionEntry = {
  goKey: "d",
  group: "manage",
  id: "developers",
  label: "Developers",
  pages: [
    {
      adminOnly: true,
      description: "Put the feedback widget in your app",
      keywords: ["in-app", "widget", "embed", "snippet", "code", "sdk"],
      path: "/in-app",
    },
    {
      adminOnly: true,
      description: "Keys for the widget, the SDK and the API",
      keywords: ["api keys", "secret", "public key", "token"],
      path: "/project/api-keys",
    },
    {
      description: "Let coding agents pick up requests",
      keywords: ["cli", "mcp", "claude", "cursor", "terminal", "agents"],
      path: "/project/agents",
    },
    {
      description: "Connect a repository and import releases",
      keywords: ["repository", "repo", "issues", "releases", "github"],
      path: "/project/github",
    },
    {
      adminOnly: true,
      description: "Send events to your own server",
      keywords: ["webhooks", "events", "endpoint", "deliveries"],
      path: "/project/webhooks",
    },
    {
      description: "Pages the AI reads before it clarifies a request",
      keywords: ["ai", "context", "website", "references", "sources"],
      path: "/project/ai-sources",
    },
  ],
};

const SETTINGS: SectionEntry = {
  goKey: ",",
  group: "manage",
  id: "settings",
  label: "Settings",
  pages: [
    {
      description: "Name, address and visibility",
      keywords: ["workspace", "organization", "slug", "url", "public", "name"],
      path: "/project/general",
    },
    {
      description: "Logo, color, cover and font of your public page",
      keywords: ["branding", "logo", "color", "cover", "font", "theme"],
      path: "/project/portal",
    },
    {
      description: "What the widget in your app offers",
      keywords: ["widget", "launcher", "live chat", "position"],
      path: "/project/widgets",
    },
    {
      description: "Invite and manage your team",
      keywords: ["team", "invite", "roles", "invitations", "people"],
      path: "/project/members",
    },
    {
      description: "Your own domain for the public page",
      keywords: ["custom domain", "subdomain", "dns", "cname"],
      path: "/project/domains",
    },
    {
      adminOnly: true,
      description: "Receive support emails in your inbox",
      keywords: ["email", "inbound", "forwarding", "address"],
      path: "/project/support-email",
    },
    {
      description: "Plan, usage and invoices",
      keywords: ["plan", "pro", "upgrade", "subscription", "usage", "invoice"],
      path: "/project/billing",
    },
  ],
};

/** Every page of a workspace, once. The rail, the menus, search and the keys read it. */
export const SECTION_TABLE: readonly SectionEntry[] = [
  INBOX,
  FEEDBACK,
  SURVEYS,
  ROADMAP,
  CHANGELOG,
  STATUS,
  DEVELOPERS,
  SETTINGS,
];
