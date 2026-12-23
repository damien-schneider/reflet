import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { TagColor } from "../feedback/tag_colors";
import { isTagColor } from "../feedback/tag_colors";

export function str(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function num(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

export function bool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

/** A switch somebody means to turn off must not be read as left out. */
export function optionalBool(
  value: unknown,
  fieldName: string
): boolean | undefined {
  if (value === undefined || value === null || typeof value === "boolean") {
    return value ?? undefined;
  }
  throw new ConvexError(`${fieldName} must be true or false`);
}

export function strArr(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return;
  }
  return value.every((v): v is string => typeof v === "string")
    ? value
    : undefined;
}

export function requireStr(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value) {
    throw new ConvexError(`Missing required field: ${fieldName}`);
  }
  return value;
}

export function requireChoice<T extends string>(
  value: unknown,
  fieldName: string,
  allowed: readonly T[]
): T {
  const choice = allowed.find((option) => option === value);
  if (choice === undefined) {
    throw new ConvexError(`${fieldName} must be one of: ${allowed.join(", ")}`);
  }
  return choice;
}

export function optionalChoice<T extends string>(
  value: unknown,
  fieldName: string,
  allowed: readonly T[]
): T | undefined {
  return value === undefined || value === null
    ? undefined
    : requireChoice(value, fieldName, allowed);
}

export function optionalTagColor(value: unknown): TagColor | undefined {
  const color = str(value);
  if (color === undefined || isTagColor(color)) {
    return color;
  }
  throw new ConvexError(`Unknown tag color: ${color}`);
}

export function requireTagColor(value: unknown): TagColor {
  const color = optionalTagColor(value);
  if (color === undefined) {
    throw new ConvexError("Missing required field: color");
  }
  return color;
}

/** Same rule for the query string and the JSON body: absent, or a whole number (numeric strings allowed). */
export function optionalInt(
  value: unknown,
  fieldName: string,
  min: 0 | 1
): number | undefined {
  if (value === undefined || value === null || value === "") {
    return;
  }
  const int =
    typeof value === "number" || typeof value === "string"
      ? Number(value)
      : Number.NaN;
  if (!Number.isInteger(int) || int < min) {
    throw new ConvexError(
      min === 1
        ? `${fieldName} must be a positive integer`
        : `${fieldName} must be zero or a positive integer`
    );
  }
  return int;
}

const isStorageId = (value: unknown): value is Id<"_storage"> =>
  typeof value === "string" && value !== "";

export function parseStorageId(
  value: string | null | undefined,
  fieldName: string
): Id<"_storage"> {
  if (!isStorageId(value)) {
    throw new ConvexError(`Missing required field: ${fieldName}`);
  }
  return value;
}

export function optionalStorageId(
  value: string | null | undefined
): Id<"_storage"> | undefined {
  return isStorageId(value) ? value : undefined;
}
