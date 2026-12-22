import type { Release } from "./release";

const STORAGE_KEY_PREFIX = "reflet_changelog_seen_";

const attempt = <T>(access: () => T, fallback: T): T => {
  try {
    return access();
  } catch {
    // Storage is off in some private windows and sandboxed frames.
    return fallback;
  }
};

/** When the visitor last looked at the notes. The changelog and the feedback widget share it. */
export const readLastSeen = (publicKey: string): number =>
  attempt(
    () => Number(localStorage.getItem(STORAGE_KEY_PREFIX + publicKey)) || 0,
    0
  );

export const isUnread = (release: Release, lastSeen: number): boolean =>
  (release.publishedAt ?? 0) > lastSeen;

export const countUnread = (releases: Release[], lastSeen: number): number =>
  releases.filter((release) => isUnread(release, lastSeen)).length;

/** Remembers the newest of these as seen. */
export const markSeen = (publicKey: string, releases: Release[]): void => {
  const latest = Math.max(
    0,
    ...releases.map((release) => release.publishedAt ?? 0)
  );
  if (latest > readLastSeen(publicKey)) {
    attempt(
      () =>
        localStorage.setItem(STORAGE_KEY_PREFIX + publicKey, String(latest)),
      undefined
    );
  }
};
