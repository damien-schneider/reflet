import {
  atomWithStorage,
  createJSONStorage,
  unstable_withStorageValidator as withStorageValidator,
} from "jotai/utils";
import type { z } from "zod";

type Subscriber = (
  key: string,
  onChange: (value: string | null) => void
) => () => void;

/** Reading and writing never fail, also where the browser blocks storage. */
const safeStorage = (storageOf: () => Storage, subscribe?: Subscriber) => ({
  getItem: (key: string) => {
    try {
      return storageOf().getItem(key);
    } catch {
      return null;
    }
  },
  removeItem: (key: string) => {
    try {
      storageOf().removeItem(key);
    } catch {
      // Storage is blocked, so there was nothing to remove.
    }
  },
  setItem: (key: string, value: string) => {
    try {
      storageOf().setItem(key, value);
    } catch {
      // Storage is blocked or full. The value still lives in memory.
    }
  },
  subscribe,
});

/** The browser says so only in the other tabs. */
const onOtherTabs: Subscriber = (key, onChange) => {
  const listen = (event: StorageEvent) => {
    if (event.key === key) {
      onChange(event.newValue);
    }
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
};

const tabStorage = safeStorage(() => window.sessionStorage);
const browserStorage = safeStorage(() => window.localStorage, onOtherTabs);

/** The schema decides whether what was stored still fits; if not, start again. */
const storedAtom =
  (storage: typeof tabStorage) =>
  <Value>(key: string, schema: z.ZodType<Value>, initial: Value) => {
    const fits = (value: unknown): value is Value =>
      schema.safeParse(value).success;
    return atomWithStorage<Value>(
      key,
      initial,
      withStorageValidator(fits)(createJSONStorage<unknown>(() => storage))
    );
  };

/** Remembered through a reload, forgotten when the tab closes. */
export const tabAtom = storedAtom(tabStorage);

/** Remembered by the browser. A change shows in all its tabs at once. */
export const browserAtom = storedAtom(browserStorage);
