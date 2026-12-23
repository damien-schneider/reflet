import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { isOrgMemberViewer, requireOrgAdmin } from "../shared/access";
import { MAX_PORTAL_HEADLINE_LENGTH } from "../shared/constants";
import { inspectFreshUpload } from "../shared/fresh_upload";
import { goneError } from "../shared/gone";
import { validateInputLength } from "../shared/validators";
import {
  getPortalAppearance,
  portalAppearanceValidator,
} from "./portal_appearance";
import { portalCover, portalFont } from "./tableFields";

const CORNERS = { label: "Corners", max: 24, min: 0 };
const SPACING = { label: "Spacing", max: 24, min: 8 };

const COVER_UPLOAD_POLICY = {
  contentTypes: {
    "image/avif": true,
    "image/jpeg": true,
    "image/png": true,
    "image/webp": true,
  },
  maxBytes: 5 * 1024 * 1024,
} as const;
const COVER_UPLOAD_ERRORS = {
  content_type: "Covers must be PNG, JPEG, WebP or AVIF images",
  missing: "Upload not found",
  too_large: "Covers must be 5 MB or smaller",
} as const;

type PortalSettings = NonNullable<Doc<"organizations">["portalSettings"]>;

const assertInRange = (
  value: number | undefined,
  range: { label: string; max: number; min: number }
): void => {
  if (
    value !== undefined &&
    !(Number.isInteger(value) && value >= range.min && value <= range.max)
  ) {
    throw new ConvexError(
      `${range.label} must be a whole number from ${range.min} to ${range.max}`
    );
  }
};

/** Takes over a file that was just uploaded and drops the one it replaces. */
const replaceCover = async (
  ctx: MutationCtx,
  settings: PortalSettings,
  storageId: Id<"_storage"> | null | undefined
): Promise<Id<"_storage"> | undefined> => {
  const current = settings.coverStorageId;
  if (storageId === undefined || storageId === current) {
    return current;
  }
  if (storageId) {
    const upload = await inspectFreshUpload(
      ctx,
      storageId,
      COVER_UPLOAD_POLICY
    );
    if (!upload.ok) {
      throw new ConvexError(COVER_UPLOAD_ERRORS[upload.reason]);
    }
  }
  if (current) {
    await ctx.storage.delete(current);
  }
  return storageId ?? undefined;
};

/** What the Portal settings page edits. The saved image is there even while another cover shows. */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = (await isOrgMemberViewer(ctx, args.organizationId))
      ? await ctx.db.get(args.organizationId)
      : null;
    if (!org) {
      return null;
    }
    const savedCover = org.portalSettings?.coverStorageId;
    return {
      ...(await getPortalAppearance(ctx, org)),
      savedCoverUrl: savedCover ? await ctx.storage.getUrl(savedCover) : null,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      ...portalAppearanceValidator.fields,
      savedCoverUrl: v.union(v.string(), v.null()),
    })
  ),
});

/** Saves the fields that are sent. The accent color stays with `organizations.mutations.update`. */
export const update = mutation({
  args: {
    corners: v.optional(v.number()),
    cover: v.optional(portalCover),
    // From `storage.generateUploadUrl`; null deletes the image.
    coverStorageId: v.optional(v.union(v.id("_storage"), v.null())),
    font: v.optional(portalFont),
    headline: v.optional(v.string()),
    organizationId: v.id("organizations"),
    spacing: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { coverStorageId, headline, organizationId, ...changes } = args;
    await requireOrgAdmin(ctx, organizationId, "change the portal");
    const org = await ctx.db.get(organizationId);
    if (!org) {
      throw goneError("workspace");
    }
    const trimmedHeadline = headline?.trim();
    validateInputLength(trimmedHeadline, MAX_PORTAL_HEADLINE_LENGTH, "Header");
    assertInRange(changes.corners, CORNERS);
    assertInRange(changes.spacing, SPACING);

    const saved = org.portalSettings ?? {};
    const storageId = await replaceCover(ctx, saved, coverStorageId);
    if (changes.cover === "image" && !storageId) {
      throw new ConvexError("Upload an image to use as the cover");
    }
    await ctx.db.patch(organizationId, {
      portalSettings: {
        ...saved,
        ...changes,
        coverStorageId: storageId,
        headline:
          trimmedHeadline === undefined
            ? saved.headline
            : trimmedHeadline || undefined,
      },
    });
    return null;
  },
  returns: v.null(),
});
