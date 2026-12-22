import type {
  Id,
  TableNames,
} from "@reflet/backend/convex/_generated/dataModel";

const isId = <T extends TableNames>(value: unknown): value is Id<T> =>
  typeof value === "string" && value.trim().length > 0;

/**
 * Turns text from outside (an address, a form, a stored choice) into an id.
 * Convex checks that it belongs to the table when it is used.
 */
export const toId = <T extends TableNames>(table: T, value: unknown): Id<T> => {
  if (!isId<T>(value)) {
    throw new Error(`Invalid ${table} ID: value must be a non-empty string`);
  }
  return value;
};

export const toOrgId = (value: string): Id<"organizations"> =>
  toId("organizations", value);
