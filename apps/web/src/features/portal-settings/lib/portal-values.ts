import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import type { PortalDraft } from "@/components/preview/preview-bridge";
import type { PortalAppearance } from "@/features/portal-settings/lib/portal-look";
import { PORTAL_BUTTON_COLOR } from "@/features/portal-settings/lib/portal-look";
import { toHexColor } from "@/lib/color-utils";

type Workspace = NonNullable<
  FunctionReturnType<typeof api.organizations.queries.getBySlug>
>;
type SavedPortal = NonNullable<
  FunctionReturnType<typeof api.organizations.portal_settings.get>
>;

/** Everything the Portal page edits, as the fields hold it. */
export interface PortalValues {
  buttonColor: string;
  corners: number;
  cover: PortalAppearance["cover"];
  /** An image uploaded on this page, until it is saved. */
  coverStorageId: Id<"_storage"> | null;
  coverUrl: string | null;
  font: PortalAppearance["font"];
  headline: string;
  hideBadge: boolean;
  logo: string | null;
  spacing: number;
}

export const toPortalValues = (
  workspace: Workspace,
  portal: SavedPortal
): PortalValues => ({
  buttonColor:
    (workspace.role === null ? undefined : workspace.savedPrimaryColor) ??
    workspace.primaryColor ??
    PORTAL_BUTTON_COLOR,
  corners: portal.corners,
  cover: portal.cover,
  coverStorageId: null,
  coverUrl: portal.savedCoverUrl,
  font: portal.font,
  headline: portal.headline,
  hideBadge: workspace.hideBranding === true,
  logo: workspace.logo ?? null,
  spacing: portal.spacing,
});

/** On Free nobody can change the color, so it never blocks a save. */
export const canSavePortal = (values: PortalValues, isPro: boolean): boolean =>
  !isPro || toHexColor(values.buttonColor) !== undefined;

/** Free shows the standard color and the badge, whatever is saved. */
export const toPortalDraft = (
  values: PortalValues,
  isPro: boolean
): PortalDraft => ({
  hideBranding: isPro && values.hideBadge,
  logo: values.logo ?? undefined,
  portal: {
    corners: values.corners,
    cover: values.cover,
    coverUrl: values.cover === "image" ? values.coverUrl : null,
    font: values.font,
    headline: values.headline,
    spacing: values.spacing,
  },
  primaryColor: isPro ? values.buttonColor : undefined,
});
