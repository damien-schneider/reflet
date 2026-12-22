import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let pending = 0;

/** How many uploads this device still has to send, as the screens under test see it. */
export const pendingUploads = {
  get: () => pending,
  set: (next: number) => {
    pending = next;
    for (const listener of listeners) {
      listener();
    }
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** Stands in for `sessions/local/local-sessions` in `vi.mock`. */
export const fakeLocalSessions = {
  purgeAccount: () => Promise.resolve(),
  useSyncStatus: () => ({
    blockedBy: null,
    isOnline: true,
    lastError: null,
    pendingBytes: 0,
    pendingOperations: useSyncExternalStore(
      pendingUploads.subscribe,
      pendingUploads.get
    ),
  }),
};
