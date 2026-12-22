import {
  ChatCircleDots,
  Code,
  GithubLogo,
  GitMerge,
  Lightning,
  Sparkle,
  Tag,
} from "@phosphor-icons/react/dist/ssr";

import { TagBadge } from "@/components/tag-badge";

const MOCKUP_PANEL =
  "overflow-hidden rounded-[28px] border border-(--marketing-edge) bg-card shadow-(--marketing-float-shadow)";

export function ExpandedAiMockup() {
  const aiAutoTags = [
    { color: "purple" as const, label: "UX" },
    { color: "blue" as const, label: "Productivity" },
  ];

  return (
    <div className={MOCKUP_PANEL}>
      <div className="border-border flex items-center justify-between border-b px-5 py-3">
        <div className="flex items-center gap-2">
          <Sparkle className="text-chart-4-text" size={15} weight="fill" />
          <span className="text-foreground text-label font-semibold">
            AI Analysis
          </span>
        </div>
        <TagBadge color="green">94% confidence</TagBadge>
      </div>
      <div className="border-border border-b px-5 py-3">
        <span className="text-caption text-muted-foreground mb-1 block tracking-wider uppercase">
          Analyzing
        </span>
        <span className="text-foreground text-label font-medium">
          Add keyboard shortcuts for power users
        </span>
      </div>
      <div className="divide-border divide-y">
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2">
            <Tag className="text-muted-foreground" size={13} />
            <span className="text-label text-muted-foreground">Auto-tags</span>
          </div>
          <div className="flex gap-1.5">
            {aiAutoTags.map((tag) => (
              <TagBadge color={tag.color} key={tag.label}>
                <Sparkle data-icon="inline-start" size={9} weight="fill" />
                {tag.label}
              </TagBadge>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2">
            <Lightning className="text-muted-foreground" size={13} />
            <span className="text-label text-muted-foreground">Priority</span>
          </div>
          <TagBadge color="orange">Medium</TagBadge>
        </div>
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2">
            <Code className="text-muted-foreground" size={13} />
            <span className="text-label text-muted-foreground">Complexity</span>
          </div>
          <span className="text-foreground text-label font-medium">
            Simple · ~2h
          </span>
        </div>
        <div className="px-5 py-3">
          <div className="mb-2 flex items-center gap-2">
            <GitMerge className="text-muted-foreground" size={13} />
            <span className="text-label text-muted-foreground">
              Duplicate detected
            </span>
          </div>
          <div className="border-border bg-muted flex items-center justify-between rounded-lg border px-3 py-2">
            <div className="flex items-center gap-2">
              <TagBadge color="yellow">87% match</TagBadge>
              <span className="text-foreground text-label">
                Vim keybindings support
              </span>
            </div>
            <span className="text-caption rounded-md bg-(--marketing-action-background) px-2 py-1 font-medium text-(--marketing-action-foreground)">
              Merge
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const CODE_LINES = [
  { hl: true, number: 1, text: "import {" },
  { hl: true, number: 2, text: "  RefletProvider," },
  { hl: true, number: 3, text: "  FeedbackButton," },
  { hl: true, number: 4, text: "} from 'reflet-sdk/react'" },
  { hl: false, number: 5, text: "" },
  { hl: false, number: 6, text: "export function App() {" },
  { hl: false, number: 7, text: "  return (" },
  { hl: true, number: 8, text: "    <RefletProvider" },
  { hl: true, number: 9, text: '      publicKey="fb_pub_…"' },
  { hl: true, number: 10, text: "    >" },
  { hl: true, number: 11, text: "      <FeedbackButton />" },
  { hl: true, number: 12, text: "    </RefletProvider>" },
  { hl: false, number: 13, text: "  )" },
  { hl: false, number: 14, text: "}" },
] as const;

export function ExpandedWidgetMockup() {
  return (
    <div className="space-y-4">
      <div className={MOCKUP_PANEL}>
        <div className="border-border bg-muted flex items-center gap-3 border-b px-4 py-2.5">
          <div className="flex gap-1.5">
            <div className="bg-destructive/60 size-2.5 rounded-full" />
            <div className="bg-warning/60 size-2.5 rounded-full" />
            <div className="bg-success/60 size-2.5 rounded-full" />
          </div>
          <span className="text-caption text-muted-foreground font-mono">
            app.tsx
          </span>
        </div>
        <div className="p-4">
          <pre className="text-label font-mono leading-6">
            {CODE_LINES.map((line) => (
              <div
                className={
                  line.hl ? "rounded bg-(--marketing-signal-soft)" : ""
                }
                key={line.number}
              >
                <span className="text-caption text-muted-foreground/60 me-4 inline-block w-4 text-end tabular-nums select-none">
                  {line.number}
                </span>
                <span
                  className={
                    line.hl ? "text-(--marketing-signal)" : "text-foreground/80"
                  }
                >
                  {line.text}
                </span>
              </div>
            ))}
          </pre>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 pr-2">
        <span className="text-label text-muted-foreground">Result →</span>
        <div className="flex h-10 items-center gap-2 rounded-full bg-(--marketing-action-background) px-4 shadow-(--marketing-action-shadow)">
          <ChatCircleDots
            className="text-(--marketing-action-foreground)"
            size={16}
            weight="fill"
          />
          <span className="text-label font-medium text-(--marketing-action-foreground)">
            Feedback
          </span>
        </div>
      </div>
    </div>
  );
}

export function ExpandedGithubMockup() {
  return (
    <div className="space-y-3">
      <div className={MOCKUP_PANEL}>
        <div className="border-border flex items-center gap-2 border-b px-4 py-3">
          <GithubLogo className="text-foreground" size={15} weight="fill" />
          <span className="text-foreground text-label font-semibold">
            GitHub Activity
          </span>
        </div>
        <div className="divide-border divide-y">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="bg-chart-4/15 flex size-6 shrink-0 items-center justify-center rounded-full">
              <Code className="text-chart-4-text" size={12} />
            </div>
            <div>
              <span className="text-foreground text-label block font-medium">
                Issue #87 created
              </span>
              <span className="text-caption text-muted-foreground">
                Linked to &quot;Add dark mode support&quot;
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="bg-warning-subtle flex size-6 shrink-0 items-center justify-center rounded-full">
              <GitMerge className="text-warning-text" size={12} />
            </div>
            <div>
              <span className="text-foreground text-label block font-medium">
                PR #142 merged
              </span>
              <span className="text-caption text-muted-foreground">
                feat: add dark mode support
              </span>
            </div>
          </div>
          <div className="bg-success-subtle flex items-center gap-3 px-4 py-3">
            <div className="bg-success-subtle flex size-6 shrink-0 items-center justify-center rounded-full">
              <span className="text-micro text-success-text font-bold">✓</span>
            </div>
            <div>
              <span className="text-label text-success-text block font-medium">
                Status → Shipped
              </span>
              <span className="text-caption text-success-text/70">
                Changelog v2.4.0 auto-generated · 3 voters notified
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExpandedRealtimeMockup() {
  return (
    <div className={MOCKUP_PANEL}>
      <div className="border-border flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="relative size-2">
            <div className="bg-success/60 absolute inset-0 rounded-full motion-safe:animate-ping" />
            <div className="bg-success relative size-2 rounded-full" />
          </div>
          <span className="text-label text-success-text font-semibold">
            Live Activity
          </span>
        </div>
        <div className="flex -space-x-1.5">
          <div className="border-card bg-chart-4 size-6 rounded-full border-2" />
          <div className="border-card bg-chart-2 size-6 rounded-full border-2" />
          <div className="border-card bg-chart-5 size-6 rounded-full border-2" />
          <div className="border-card bg-border flex size-6 items-center justify-center rounded-full border-2">
            <span className="text-micro text-muted-foreground font-medium">
              +4
            </span>
          </div>
        </div>
      </div>
      <div className="divide-border divide-y">
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="bg-chart-4 size-5 rounded-full" />
          <span className="text-foreground text-label flex-1">
            Sarah voted on &quot;Dark mode&quot;
          </span>
          <span className="text-caption text-muted-foreground">just now</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="bg-chart-2 size-5 rounded-full" />
          <span className="text-foreground text-label flex-1">
            Mike commented on &quot;API rate limits&quot;
          </span>
          <span className="text-caption text-muted-foreground">2s ago</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5">
          <div className="bg-chart-5 size-5 rounded-full" />
          <span className="text-foreground text-label flex-1">
            Priya moved &quot;SSO&quot; to In Progress
          </span>
          <span className="text-caption text-muted-foreground">5s ago</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5 opacity-60">
          <div className="bg-warning size-5 rounded-full" />
          <span className="text-foreground text-label flex-1">
            Alex submitted new feedback
          </span>
          <span className="text-caption text-muted-foreground">12s ago</span>
        </div>
      </div>
    </div>
  );
}

const API_ENDPOINTS = [
  {
    method: "GET",
    note: "List all",
    path: "/api/v1/feedback",
    tone: "text-chart-1-text",
  },
  {
    method: "POST",
    note: "Create",
    path: "/api/v1/feedback",
    tone: "text-chart-2-text",
  },
  {
    method: "PATCH",
    note: "Update",
    path: "/api/v1/feedback/:id",
    tone: "text-chart-3-text",
  },
] as const;

const WEBHOOK_EVENTS = [
  "feedback.created",
  "status.changed",
  "vote.added",
] as const;

export function ExpandedApiMockup() {
  return (
    <div className={MOCKUP_PANEL}>
      <div className="text-label grid grid-cols-[auto_1fr_auto] gap-x-4 p-6 font-mono leading-8">
        <span className="text-muted-foreground col-span-3">
          # Feedback endpoints
        </span>
        {API_ENDPOINTS.map((endpoint) => (
          <div className="contents" key={endpoint.method}>
            <span className={endpoint.tone}>{endpoint.method}</span>
            <span className="text-foreground truncate">{endpoint.path}</span>
            <span className="text-muted-foreground"># {endpoint.note}</span>
          </div>
        ))}
        <span className="text-muted-foreground col-span-3 mt-3 border-t border-(--marketing-hairline) pt-3">
          # Webhooks
        </span>
        {WEBHOOK_EVENTS.map((event) => (
          <div className="contents" key={event}>
            <span className="text-chart-4-text">HOOK</span>
            <span className="text-foreground col-span-2">{event}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
