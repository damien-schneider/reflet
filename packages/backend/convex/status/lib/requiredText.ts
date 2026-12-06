import { ConvexError } from "convex/values";
import { validateInputLength } from "../../shared/validators";

export const parseRequiredText = (
  text: string,
  maxLength: number,
  fieldName: string
): string => {
  const trimmed = text.trim();
  if (trimmed === "") {
    throw new ConvexError(`${fieldName} is required`);
  }
  validateInputLength(trimmed, maxLength, fieldName);
  return trimmed;
};
