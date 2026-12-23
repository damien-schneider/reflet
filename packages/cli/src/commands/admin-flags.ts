import type { RefletAdminClient } from "../api/client";

export type Flags = Record<string, string | undefined>;

export interface CommandSpec {
  args?: string;
  flags?: string[];
  run: (
    client: RefletAdminClient,
    positional: string[],
    flags: Flags
  ) => Promise<unknown>;
}

export function arg(positional: string[], index: number, name: string): string {
  const value = positional[index];
  if (!value) {
    throw new Error(`Missing <${name}>`);
  }
  return value;
}

export function bool(value: string | undefined): boolean | undefined {
  if (value === undefined) {
    return;
  }
  if (value === "true" || value === "false") {
    return value === "true";
  }
  throw new Error(`Expected true or false, got "${value}"`);
}

/** A whole number of at least `min`: 1 for limits, 0 for offsets. */
export function wholeNumber(
  value: string | undefined,
  name: string,
  min: number
): number | undefined {
  if (value === undefined) {
    return;
  }
  const parsed = Number(value);
  if (value.trim() === "" || !Number.isInteger(parsed) || parsed < min) {
    throw new Error(
      `--${name} takes a whole number from ${min}, got "${value}"`
    );
  }
  return parsed;
}

export function list(value: string | undefined): string[] | undefined {
  return value
    ?.split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Digits only means epoch milliseconds; anything else is parsed as a date. */
const EPOCH_MS = /^\d+$/;

export function timestamp(value: string | undefined): number | undefined {
  if (value === undefined) {
    return;
  }
  const parsed = EPOCH_MS.test(value) ? Number(value) : Date.parse(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Expected epoch ms or ISO date, got "${value}"`);
  }
  return parsed;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

/** A day without a time, as the API keeps it. A time after an ISO day is left out. */
export function day(value: string | undefined): number | undefined {
  return timestamp(value && (ISO_DAY.exec(value)?.[0] ?? value));
}

export function json<T>(value: string | undefined): T | undefined {
  return value === undefined ? undefined : JSON.parse(value);
}

export function req(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`Missing --${name}`);
  }
  return value;
}

export function choice<T extends string>(
  value: string,
  allowed: readonly T[]
): T {
  const match = allowed.find((item) => item === value);
  if (!match) {
    throw new Error(`Expected one of ${allowed.join(", ")}, got "${value}"`);
  }
  return match;
}

/** Like `choice`, for a flag that may be left out. */
export function optionalChoice<T extends string>(
  value: string | undefined,
  allowed: readonly T[]
): T | undefined {
  return value === undefined ? undefined : choice(value, allowed);
}
