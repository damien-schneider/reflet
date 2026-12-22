/** Editors that open with the prompt already written, by their own address. */
export const EDITORS = [
  {
    address: "cursor://anysphere.cursor-tools/openComposer?prompt=",
    id: "cursor",
    label: "Open in Cursor",
  },
  {
    address: "vscode://GitHub.copilot-chat/openChat?prompt=",
    id: "vscode-copilot",
    label: "Open in VS Code",
  },
  {
    address: "windsurf://codeium.windsurf/openChat?prompt=",
    id: "windsurf",
    label: "Open in Windsurf",
  },
] as const;

export type Editor = (typeof EDITORS)[number];

export function openEditor({ address }: Editor, prompt: string): void {
  window.open(
    `${address}${encodeURIComponent(prompt)}`,
    "_blank",
    "noopener,noreferrer"
  );
}

/** What fits in the address of Copilot Workspace. */
const MAX_TASK = 500;

export function openCopilotWorkspace(repository: string, prompt: string): void {
  const task = encodeURIComponent(prompt.slice(0, MAX_TASK));
  window.open(
    `https://copilot-workspace.githubnext.com/${repository}?task=${task}`,
    "_blank",
    "noopener,noreferrer"
  );
}
