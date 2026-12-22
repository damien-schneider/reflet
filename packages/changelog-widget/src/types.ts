import type { Release } from "@reflet/widget-core/release/release";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";

/** One release, as the API gives it. */
export type ChangelogEntry = Release;

/** What a page can say in `window.RefletChangelog`. */
export interface ChangelogWidgetConfig {
  /** Opens the notes by themselves when some are new. */
  autoOpenForNew?: boolean;
  locale?: string;
  /** How many releases to show. Defaults to 10. */
  maxEntries?: number;
  /**
   * `card` shows a small card when something is new. `popup` shows nothing
   * until your code opens it. `trigger` opens from an element of your page.
   */
  mode?: "card" | "popup" | "trigger";
  onClose?: () => void;
  /** Runs when somebody picks a release, in place of the link to your board. */
  onEntryClick?: (entry: ChangelogEntry) => void;
  onOpen?: () => void;
  position?: "bottom-right" | "bottom-left";
  /** A hex color for the buttons. Defaults to the color of the workspace. */
  primaryColor?: string;
  publicKey: string;
  /** Defaults to light. `auto` follows the visitor's system. */
  theme?: WidgetTheme;
  /** What opens the notes in `trigger` mode. Defaults to `[data-reflet-changelog]`. */
  triggerSelector?: string;
}
