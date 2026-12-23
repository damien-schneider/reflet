import type { ChangelogWidgetConfig } from "./types";
import type { RefletChangelogWidget } from "./widget";

type Command = (...args: unknown[]) => unknown;

declare global {
  interface Window {
    Reflet?: Command &
      Partial<ChangelogWidgetConfig> & {
        _changelogWidget?: RefletChangelogWidget;
      };
  }
}

const run = (command: unknown, widget: RefletChangelogWidget): unknown => {
  switch (command) {
    case "open_changelog":
      return widget.open();
    case "close_changelog":
      return widget.close();
    case "get_unread_changelog_count":
      return widget.getUnreadCount();
    case "mark_changelog_read":
      return widget.markAsRead();
    default:
      return;
  }
};

/**
 * `window.Reflet("open_changelog")`. A function another widget left there
 * keeps its commands.
 */
export const registerCommands = (widget: RefletChangelogWidget): void => {
  const existing = window.Reflet;
  const other: Command | null =
    typeof existing === "function" ? existing : null;
  const command: Command = (...args) =>
    other && !String(args[0]).includes("changelog")
      ? other(...args)
      : run(args[0], widget);
  window.Reflet = Object.assign(command, existing, {
    _changelogWidget: widget,
  });
};
