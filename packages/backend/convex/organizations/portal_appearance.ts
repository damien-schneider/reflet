import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { portalCover, portalFont } from "./tableFields";

/** How the public portal looks. Every field has a value, set or not. */
export const portalAppearanceValidator = v.object({
  corners: v.number(),
  cover: portalCover,
  coverUrl: v.union(v.string(), v.null()),
  font: portalFont,
  headline: v.string(),
  showStats: v.boolean(),
  spacing: v.number(),
});

export type PortalAppearance = Infer<typeof portalAppearanceValidator>;

const DEFAULT_APPEARANCE: PortalAppearance = {
  corners: 14,
  cover: "none",
  coverUrl: null,
  font: "instrument_sans",
  headline: "What could we improve?",
  showStats: false,
  spacing: 16,
};

export const getPortalAppearance = async (
  ctx: QueryCtx,
  org: Doc<"organizations">
): Promise<PortalAppearance> => {
  const { coverStorageId, ...settings } = org.portalSettings ?? {};
  const coverUrl =
    settings.cover === "image" && coverStorageId
      ? await ctx.storage.getUrl(coverStorageId)
      : null;
  const appearance = { ...DEFAULT_APPEARANCE, ...settings, coverUrl };
  return appearance.cover === "image" && !coverUrl
    ? { ...appearance, cover: "none" }
    : appearance;
};
