/** Editors that open with the prompt already written, by their documented links. */
export const EDITORS = [
  {
    address: "cursor://anysphere.cursor-deeplink/prompt?text=",
    id: "cursor",
    label: "Open in Cursor",
  },
  {
    address: "vscode://agents/new?prompt=",
    id: "vscode",
    label: "Open in VS Code",
  },
] as const;

export type Editor = (typeof EDITORS)[number];

/** Cursor ignores longer links. */
const LONGEST_LINK = 10_000;
const PASTE_HINT = "The whole request is on the clipboard. Paste it here.";

export function openEditor({ address }: Editor, prompt: string): void {
  const link = `${address}${encodeURIComponent(prompt)}`;
  window.open(
    link.length > LONGEST_LINK
      ? `${address}${encodeURIComponent(PASTE_HINT)}`
      : link,
    "_blank",
    "noopener,noreferrer"
  );
}
