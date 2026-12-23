import type { PortalValues } from "@/features/portal-settings/lib/portal-values";
import type { GeneralValues } from "@/features/project/lib/general-values";
import type { WidgetValues } from "@/features/widget-settings/lib/widget-values";
import type { KeptEdits } from "@/hooks/use-kept-edits";
import { memoryAtom } from "@/store/tab-atom";

/**
 * A settings page keeps its unsaved edits here instead of in the page, so a
 * look at another page loses nothing. They are kept by workspace.
 */
const createDraftsAtom = <Values extends object>() =>
  memoryAtom<KeptEdits<Values>>({});

export const generalDraftsAtom = createDraftsAtom<GeneralValues>();
export const portalDraftsAtom = createDraftsAtom<PortalValues>();
export const widgetDraftsAtom = createDraftsAtom<WidgetValues>();
