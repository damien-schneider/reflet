/** Where the request stands in the queue while the agent works. */
export type QueueState = "waiting" | "claimed" | "in_review" | "shipped";

export interface TerminalLine {
  /** A command is typed, the rest is what comes back. */
  kind: "command" | "output" | "done";
  /** What the queue shows once this line is on screen. */
  queue: QueueState;
  text: string;
}

export const QUEUED_REQUEST = {
  agent: "jonas@jonas-mbp",
  title: "Export button does nothing on Safari",
  votes: 3,
} as const;

/** One run of the loop that `npx reflet-cli agent install` teaches an agent. */
export const TERMINAL_LINES = [
  {
    kind: "command",
    queue: "waiting",
    text: "npx reflet-cli@latest feedback claim-next --json",
  },
  {
    kind: "output",
    queue: "claimed",
    text: "“Export button does nothing on Safari”, yours for two hours",
  },
  {
    kind: "command",
    queue: "claimed",
    text: "npx reflet-cli@latest screenshot download k179c",
  },
  {
    kind: "output",
    queue: "claimed",
    text: "1 screenshot, ExportMenu.tsx:48, 2 console errors",
  },
  {
    kind: "output",
    queue: "claimed",
    text: "Fixed the download for Safari, 14 tests pass",
  },
  {
    kind: "output",
    queue: "in_review",
    text: "Opened #486, “fixes reflet:k179c”",
  },
  {
    kind: "command",
    queue: "in_review",
    text: 'npx reflet-cli@latest feedback comment k179c --body "Fixed in #486"',
  },
  {
    kind: "done",
    queue: "shipped",
    text: "#486 merged. The request is shipped.",
  },
] as const satisfies readonly TerminalLine[];

/** The queue after `step` lines. */
export const queueAfter = (step: number): QueueState =>
  TERMINAL_LINES[step - 1]?.queue ?? "waiting";
