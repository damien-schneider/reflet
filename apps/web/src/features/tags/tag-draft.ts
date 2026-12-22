import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import { categoryIsPublic } from "@reflet/backend/convex/feedback/categories/audience";
import type { TagColor } from "@reflet/backend/convex/feedback/tag_colors";
import { TAG_COLORS } from "@reflet/backend/convex/feedback/tag_colors";

export type EditableTag = Pick<
  Doc<"tags">,
  "_id" | "color" | "description" | "icon" | "name" | "settings"
>;

export interface TagDraft {
  color: TagColor;
  /** What belongs under this tag. AI sorting reads it too. */
  description: string;
  icon: string | undefined;
  isPublic: boolean;
  name: string;
}

export const MAX_TAG_NAME = 40;

/** A new tag gets a colour nobody uses yet, so two tags never look alike. */
export const freeColor = (tags: readonly EditableTag[]): TagColor => {
  const used = new Set(tags.map(({ color }) => color));
  const vivid = TAG_COLORS.filter(
    (color) => color !== "default" && color !== "gray"
  );
  return vivid.find((color) => !used.has(color)) ?? "blue";
};

export const draftOf = (
  tag: EditableTag | null,
  tags: readonly EditableTag[]
): TagDraft =>
  tag
    ? {
        color: tag.color,
        description: tag.description ?? "",
        icon: tag.icon,
        isPublic: categoryIsPublic(tag),
        name: tag.name,
      }
    : {
        color: freeColor(tags),
        description: "",
        icon: undefined,
        isPublic: true,
        name: "",
      };

/** Why a name cannot be saved, or null when it can. */
export const nameProblem = (
  name: string,
  others: readonly { _id: Id<"tags">; name: string }[]
): string | null => {
  const wanted = name.trim().toLowerCase();
  if (!wanted) {
    return "Give the tag a name.";
  }
  return others.some((tag) => tag.name.trim().toLowerCase() === wanted)
    ? "There is a tag with this name already."
    : null;
};
