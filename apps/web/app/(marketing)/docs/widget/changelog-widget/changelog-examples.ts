export const CARD = `<script
  src="https://www.reflet.app/widget/reflet-changelog.v1.js"
  data-public-key="fb_pub_xxx"
  data-theme="auto"
  defer
></script>`;

export const OWN_BUTTON = `<button type="button" data-reflet-changelog>
  What’s new <span data-reflet-changelog-badge></span>
</button>
<script
  src="https://www.reflet.app/widget/reflet-changelog.v1.js"
  data-public-key="fb_pub_xxx"
  data-mode="trigger"
  defer
></script>`;

export const REACT_BUTTON = `"use client";

import { ChangelogWidget } from "reflet-sdk/react";

export function Updates() {
  return (
    <>
      <button data-reflet-changelog type="button">
        What’s new <span data-reflet-changelog-badge />
      </button>
      <ChangelogWidget mode="trigger" publicKey="fb_pub_xxx" />
    </>
  );
}`;

export const OPTIONS = [
  ["publicKey, data-public-key", "string, required", "Your public key."],
  [
    "mode, data-mode",
    '"card" | "popup" | "trigger"',
    "`card` (default) shows a small card first. `popup` shows nothing until you open it. `trigger` opens from your own button.",
  ],
  [
    "triggerSelector, data-trigger-selector",
    "CSS selector",
    "Your buttons. Defaults to `[data-reflet-changelog]`.",
  ],
  [
    "maxEntries, data-max-entries",
    "number",
    "How many releases to load: 10 by default, at most 100.",
  ],
  [
    "position, data-position",
    '"bottom-right" | "bottom-left"',
    "The corner of the card.",
  ],
  [
    "theme, data-theme",
    '"light" | "dark" | "auto"',
    "Defaults to `light`. `auto` follows the visitor's system.",
  ],
  ["primaryColor, data-color", "CSS color", "Buttons and badge."],
  [
    "autoOpenForNew, data-auto-open",
    "boolean",
    "Opens the panel by itself when something is new. Not in `trigger` mode.",
  ],
] as const;

export const METHODS = `// Once the script has started.
window.Reflet("open_changelog");
window.Reflet("close_changelog");
window.Reflet("mark_changelog_read");
const unread = window.Reflet("get_unread_changelog_count");

// Or on the widget itself.
const widget = window.__refletChangelogWidgetInstance;
widget.toggle();
widget.destroy();`;
