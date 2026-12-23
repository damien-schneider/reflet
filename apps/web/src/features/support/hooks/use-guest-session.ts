"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import { browserStorage } from "@/lib/safe-storage";

const guestSessionSchema = z.object({
  guestEmail: z.string(),
  guestId: z.string(),
});

type StoredGuestSession = z.infer<typeof guestSessionSchema>;

export interface GuestSession {
  clearGuestSession: () => void;
  /** Makes the id on first use, so reading a page stores nothing. */
  ensureGuestId: () => string;
  guestEmail: string | null;
  guestId: string | null;
  saveGuestSession: (email: string) => string;
}

const listenersByKey = new Map<string, Set<() => void>>();
const snapshotCache = new Map<string, StoredGuestSession | null>();

const getStorageKey = (orgSlug: string) => `support_guest_${orgSlug}`;

function parseSession(raw: string | null): StoredGuestSession | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = guestSessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// useSyncExternalStore requires a stable snapshot reference between changes
function readSession(key: string): StoredGuestSession | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (!snapshotCache.has(key)) {
    snapshotCache.set(key, parseSession(browserStorage.getItem(key)));
  }
  return snapshotCache.get(key) ?? null;
}

function subscribe(key: string, onStoreChange: () => void) {
  const listeners = listenersByKey.get(key) ?? new Set();
  listeners.add(onStoreChange);
  listenersByKey.set(key, listeners);

  return () => {
    listeners.delete(onStoreChange);
  };
}

function writeSession(key: string, session: StoredGuestSession | null) {
  if (session) {
    browserStorage.setItem(key, JSON.stringify(session));
  } else {
    browserStorage.removeItem(key);
  }
  snapshotCache.set(key, session);

  for (const listener of listenersByKey.get(key) ?? []) {
    listener();
  }
}

export function useGuestSession(orgSlug: string): GuestSession {
  const key = getStorageKey(orgSlug);

  const session = useSyncExternalStore(
    (onStoreChange) => subscribe(key, onStoreChange),
    () => readSession(key),
    () => null
  );

  const save = (email: string) => {
    const guestId = readSession(key)?.guestId ?? crypto.randomUUID();
    writeSession(key, { guestEmail: email, guestId });
    return guestId;
  };

  return {
    clearGuestSession: () => writeSession(key, null),
    ensureGuestId: () => save(readSession(key)?.guestEmail ?? ""),
    guestEmail: session?.guestEmail || null,
    guestId: session?.guestId ?? null,
    saveGuestSession: save,
  };
}
