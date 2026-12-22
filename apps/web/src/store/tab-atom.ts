import {
  atomWithStorage,
  createJSONStorage,
  unstable_withStorageValidator as withStorageValidator,
} from "jotai/utils";
import type { z } from "zod";

const tabStorage = {
  getItem: (key: string) => {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  removeItem: (key: string) => {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Storage is blocked, so there was nothing to remove.
    }
  },
  setItem: (key: string, value: string) => {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Storage is blocked or full. The value still lives in memory.
    }
  },
};

/**
 * An atom the tab remembers through a reload and forgets when it closes. The
 * schema decides whether what was stored still fits; if not, it starts again.
 */
export const tabAtom = <Value>(
  key: string,
  schema: z.ZodType<Value>,
  initial: Value
) => {
  const fits = (value: unknown): value is Value =>
    schema.safeParse(value).success;
  return atomWithStorage<Value>(
    key,
    initial,
    withStorageValidator(fits)(createJSONStorage<unknown>(() => tabStorage))
  );
};
