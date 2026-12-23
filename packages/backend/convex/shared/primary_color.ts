import { ConvexError } from "convex/values";

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** The color of the buttons, in a workspace and in its live chats. */
export const parsePrimaryColor = (color: string): string => {
  const trimmed = color.trim();
  if (!HEX_COLOR.test(trimmed)) {
    throw new ConvexError(
      "Enter the primary color as a hex value, like #5c6d4f."
    );
  }
  return trimmed;
};
