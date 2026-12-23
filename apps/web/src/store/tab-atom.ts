import { toast } from "@ctrl-ui/react/ui/toast";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import type { z } from "zod";

type Subscriber = (key: string, onChange: () => void) => () => void;

/** Reading and writing never fail, also where the browser blocks storage. */
const safeStorage = (storageOf: () => Storage) => ({
  getItem: (key: string) => {
    try {
      return storageOf().getItem(key);
    } catch {
      return null;
    }
  },
  keys: () => {
    try {
      return Object.keys(storageOf());
    } catch {
      return [];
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
});

const tabStorage = safeStorage(() => window.sessionStorage);
const browserStorage = safeStorage(() => window.localStorage);

/** The browser says so only in the other tabs. */
const onOtherTabs: Subscriber = (key, onChange) => {
  const listen = (event: StorageEvent) => {
    if (event.key === key) {
      onChange();
    }
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
};

/** What lives in memory, on screen or not. */
const memories = new Set<() => void>();

/** The atoms of this tab that are on screen. The others read again later. */
const openAtoms = new Set<() => void>();

const onForgotten: Subscriber = (_key, onChange) => {
  openAtoms.add(onChange);
  return () => {
    openAtoms.delete(onChange);
  };
};

/** The schema decides whether what was stored still fits. If not, it goes. */
const storedAtom =
  <Key extends string>(storage: typeof tabStorage, subscribe: Subscriber) =>
  <Value>(key: Key, schema: z.ZodType<Value>, initial: Value) => {
    const json = createJSONStorage<unknown>(() => storage);
    const read = (): Value => {
      const stored = schema.safeParse(json.getItem(key, initial));
      if (stored.success) {
        return stored.data;
      }
      storage.removeItem(key);
      return initial;
    };
    return atomWithStorage<Value>(key, initial, {
      getItem: read,
      removeItem: json.removeItem,
      setItem: json.setItem,
      subscribe: (_key, onChange) => subscribe(key, () => onChange(read())),
    });
  };

const TAB_PREFIX = "reflet:";

export type TabKey = `${typeof TAB_PREFIX}${string}`;

/**
 * What one person has open or has started in this tab. The start of the key
 * is how signing out finds it.
 */
export const tabAtom = storedAtom<TabKey>(tabStorage, onForgotten);

/**
 * Like `tabAtom`, for what a reload may lose: files, which cannot be stored,
 * and forms that warn before the tab closes.
 */
export const memoryAtom = <Value>(initial: Value) => {
  let kept = initial;
  const forget = () => {
    kept = initial;
  };
  memories.add(forget);
  return atomWithStorage<Value>("memory", initial, {
    getItem: () => kept,
    removeItem: forget,
    setItem: (_key, value) => {
      kept = value;
    },
    subscribe: (key, onChange) => onForgotten(key, () => onChange(kept)),
  });
};

/** Remembered by the browser. A change shows in all its tabs at once. */
export const browserAtom = storedAtom(browserStorage, onOtherTabs);

/** What a visitor wanted to do before they had to sign in for it. */
export const WAITING_ACTION_KEY = "reflet_portal_action";

const SIGNED_OUT_KEY = "reflet_signed_out";

const forgetThisTab = () => {
  for (const key of tabStorage.keys()) {
    if (key.startsWith(TAB_PREFIX)) {
      tabStorage.removeItem(key);
    }
  }
  for (const forget of memories) {
    forget();
  }
  for (const readAgain of openAtoms) {
    readAgain();
  }
  // A notice waits for its button, which goes to the work of this person.
  toast.dismiss();
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", ({ key, newValue }) => {
    if (key === SIGNED_OUT_KEY && newValue) {
      forgetThisTab();
    }
  });
}

/**
 * After signing out. Whoever uses this browser next finds nothing of this
 * person, in no tab. What belongs to the browser itself stays.
 */
export const forgetPerson = () => {
  browserStorage.removeItem(WAITING_ACTION_KEY);
  forgetThisTab();
  // Setting a key is how the other tabs hear of it. Nothing has to stay.
  browserStorage.setItem(SIGNED_OUT_KEY, "true");
  browserStorage.removeItem(SIGNED_OUT_KEY);
};
