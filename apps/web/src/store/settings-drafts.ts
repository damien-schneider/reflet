import { atom } from "jotai";
import type { PortalValues } from "@/features/portal-settings/lib/portal-values";
import type { GeneralValues } from "@/features/project/lib/general-values";
import type { WidgetValues } from "@/features/widget-settings/lib/widget-values";

/** Edits that are not saved yet, by workspace. */
export type DraftsByWorkspace<Values extends object> = Readonly<
  Record<string, Partial<Values>>
>;

/**
 * A settings page keeps its unsaved edits here instead of in the page, so a
 * look at another page loses nothing.
 */
export const createDraftsAtom = <Values extends object>() =>
  atom<DraftsByWorkspace<Values>>({});

export const generalDraftsAtom = createDraftsAtom<GeneralValues>();
export const portalDraftsAtom = createDraftsAtom<PortalValues>();
export const widgetDraftsAtom = createDraftsAtom<WidgetValues>();
