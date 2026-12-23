import { browserStorage } from "@/lib/safe-storage";

/** The widgets of a preview ask nobody, so any key will do. */
export const PREVIEW_KEY = "preview";

/** Where a widget keeps which notes this browser has read. All are new again. */
export const forgetReadNotes = () =>
  browserStorage.removeItem(`reflet_changelog_seen_${PREVIEW_KEY}`);
