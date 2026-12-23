import { useFocusHeir } from "@/hooks/use-focus-heir";

/** One bar per page. The notice of a failed save is somewhere else on it. */
export const SAVE_BUTTON_ID = "save-changes";

/** Discard and "Try again" go away when they are pressed. Save always stays. */
export const useFocusOnSave = () =>
  useFocusHeir(() => document.getElementById(SAVE_BUTTON_ID));
