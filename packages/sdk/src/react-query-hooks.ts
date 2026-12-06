import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRefletClient } from "./react-context";
import type { UseQueryResult } from "./react-hooks-types";
import type {
  ChangelogEntry,
  Comment,
  FeedbackDetail,
  FeedbackItem,
  FeedbackListParams,
  OrganizationConfig,
  Roadmap,
} from "./types";

// ============================================
// Generic query hook — single source of truth
// ============================================

/** `fetchFn` undefined disables the query; only the latest request may write data, error or loading. */
function useRefletQuery<T>(
  fetchFn: (() => Promise<T>) | undefined
): UseQueryResult<T> {
  const [data, setData] = useState<T | undefined>();
  // The request still loading; 0 is the first one, about to start.
  const [pendingRequest, setPendingRequest] = useState<number | null>(0);
  const [error, setError] = useState<Error | null>(null);
  const latestRequest = useRef(0);

  const refetch = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    if (!fetchFn) {
      return;
    }
    setPendingRequest(request);
    setError(null);
    try {
      const result = await fetchFn();
      if (request === latestRequest.current) {
        setData(result);
      }
    } catch (err) {
      if (request === latestRequest.current) {
        setError(err instanceof Error ? err : new Error("Request failed"));
      }
    } finally {
      setPendingRequest((pending) => (pending === request ? null : pending));
    }
  }, [fetchFn]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return {
    data,
    error,
    isLoading: fetchFn !== undefined && pendingRequest !== null,
    refetch,
  };
}

// ============================================
// Organization Config Hook
// ============================================

export function useOrganizationConfig(): UseQueryResult<OrganizationConfig> {
  const client = useRefletClient();
  const fetchFn = useCallback(() => client.getConfig(), [client]);
  return useRefletQuery(fetchFn);
}

// ============================================
// Feedback List Hook
// ============================================

export interface UseFeedbackListOptions extends FeedbackListParams {
  enabled?: boolean;
}

export function useFeedbackList(
  options: UseFeedbackListOptions = {}
): UseQueryResult<{ items: FeedbackItem[]; total: number; hasMore: boolean }> {
  const client = useRefletClient();
  const {
    enabled = true,
    statusId,
    status,
    search,
    sortBy,
    limit,
    offset,
  } = options;

  const params = useMemo(
    () => ({ limit, offset, search, sortBy, status, statusId }),
    [statusId, status, search, sortBy, limit, offset]
  );

  const fetchFn = useMemo(
    () => (enabled ? () => client.list(params) : undefined),
    [client, enabled, params]
  );
  return useRefletQuery(fetchFn);
}

// ============================================
// Single Feedback Hook
// ============================================

export function useFeedback(
  feedbackId: string | undefined
): UseQueryResult<FeedbackDetail> {
  const client = useRefletClient();

  const fetchFn = useMemo(
    () => (feedbackId ? () => client.get(feedbackId) : undefined),
    [client, feedbackId]
  );

  return useRefletQuery(fetchFn);
}

// ============================================
// Comments Hook
// ============================================

export function useComments(
  feedbackId: string | undefined,
  sortBy: "newest" | "oldest" = "oldest"
): UseQueryResult<Comment[]> {
  const client = useRefletClient();

  const fetchFn = useMemo(
    () =>
      feedbackId ? () => client.getComments(feedbackId, sortBy) : undefined,
    [client, feedbackId, sortBy]
  );

  return useRefletQuery(fetchFn);
}

// ============================================
// Roadmap Hook
// ============================================

export function useRoadmap(): UseQueryResult<Roadmap> {
  const client = useRefletClient();
  const fetchFn = useCallback(() => client.getRoadmap(), [client]);
  return useRefletQuery(fetchFn);
}

// ============================================
// Changelog Hook
// ============================================

export function useChangelog(limit?: number): UseQueryResult<ChangelogEntry[]> {
  const client = useRefletClient();
  const fetchFn = useCallback(
    () => client.getChangelog(limit),
    [client, limit]
  );
  return useRefletQuery(fetchFn);
}

// ============================================
// Unread Changelog Count Hook
// ============================================

const CHANGELOG_STORAGE_KEY_PREFIX = "reflet_changelog_seen_";

function subscribeToStorage(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function readLastSeen(storageKey: string): number {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? Number(stored) : 0;
  } catch {
    return 0;
  }
}

export function useUnreadChangelogCount(publicKey: string): {
  unreadCount: number;
  markAsRead: () => void;
} {
  const { data: entries } = useChangelog();
  const [readMark, setReadMark] = useState<{
    storageKey: string;
    timestamp: number;
  } | null>(null);

  const storageKey = `${CHANGELOG_STORAGE_KEY_PREFIX}${publicKey}`;
  const storedLastSeen = useSyncExternalStore(
    subscribeToStorage,
    () => readLastSeen(storageKey),
    () => 0
  );
  const markedLastSeen =
    readMark?.storageKey === storageKey ? readMark.timestamp : 0;
  const lastSeen = Math.max(storedLastSeen, markedLastSeen);

  let unreadCount = 0;
  for (const entry of entries ?? []) {
    if (entry.publishedAt && entry.publishedAt > lastSeen) {
      unreadCount++;
    }
  }

  const markAsRead = useCallback(() => {
    if (!entries || entries.length === 0) {
      return;
    }

    let latestTimestamp = 0;
    for (const entry of entries) {
      if (entry.publishedAt && entry.publishedAt > latestTimestamp) {
        latestTimestamp = entry.publishedAt;
      }
    }

    if (latestTimestamp > 0) {
      try {
        localStorage.setItem(storageKey, String(latestTimestamp));
      } catch {
        // localStorage unavailable
      }
      setReadMark({ storageKey, timestamp: latestTimestamp });
    }
  }, [entries, storageKey]);

  return { markAsRead, unreadCount };
}
