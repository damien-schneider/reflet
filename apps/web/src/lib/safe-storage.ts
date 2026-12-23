/**
 * The storage of the browser, which some people block. Reading and writing
 * never fail: what the browser refuses lasts until they leave the page.
 */
const safeStorage = (storageOf: () => Storage) => {
  const refused = new Map<string, string>();
  return {
    getItem: (key: string): string | null => {
      try {
        return refused.get(key) ?? storageOf().getItem(key);
      } catch {
        return null;
      }
    },
    keys: (): string[] => {
      try {
        return [...refused.keys(), ...Object.keys(storageOf())];
      } catch {
        return [...refused.keys()];
      }
    },
    removeItem: (key: string): void => {
      refused.delete(key);
      try {
        storageOf().removeItem(key);
      } catch {
        // Blocked, so there was nothing to remove.
      }
    },
    /** Answers whether it is still there on the next visit. */
    setItem: (key: string, value: string): boolean => {
      try {
        storageOf().setItem(key, value);
        refused.delete(key);
        return true;
      } catch {
        refused.set(key, value);
        return false;
      }
    },
  };
};

export type SafeStorage = ReturnType<typeof safeStorage>;

/** Until this tab closes. */
export const tabStorage = safeStorage(() => window.sessionStorage);

/** For good, and in every tab. */
export const browserStorage = safeStorage(() => window.localStorage);
