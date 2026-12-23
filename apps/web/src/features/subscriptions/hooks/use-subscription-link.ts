"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SubscriptionOutcome } from "@/features/subscriptions/lib/subscription-outcome";
import {
  CONFIRM_FAILED,
  releasesConfirmed,
  releasesUnsubscribed,
  statusConfirmed,
  statusUnsubscribed,
  UNSUBSCRIBE_FAILED,
} from "@/features/subscriptions/lib/subscription-outcome";

export type SubscriptionAction = "confirm" | "unsubscribe";

type RunToken = (token: string) => Promise<SubscriptionOutcome>;

const FAILED = { confirm: CONFIRM_FAILED, unsubscribe: UNSUBSCRIBE_FAILED };

function useTokenRunner(action: SubscriptionAction, list: string | null) {
  const { subscriptions: releases } = api.changelog;
  const { subscriptions: status } = api.status;
  const confirmReleases = useMutation(releases.confirmByToken);
  const unsubscribeReleases = useMutation(releases.unsubscribeByToken);
  const confirmStatus = useMutation(status.confirm);
  const unsubscribeStatus = useMutation(status.unsubscribe);

  const runners = new Map<string, RunToken>([
    [
      "confirm:changelog",
      async (token) => releasesConfirmed(await confirmReleases({ token })),
    ],
    [
      "unsubscribe:changelog",
      async (token) =>
        releasesUnsubscribed(await unsubscribeReleases({ token })),
    ],
    [
      "confirm:status",
      async (token) => statusConfirmed(await confirmStatus({ token })),
    ],
    [
      "unsubscribe:status",
      async (token) => statusUnsubscribed(await unsubscribeStatus({ token })),
    ],
  ]);

  return runners.get(`${action}:${list}`);
}

/** Does what the link in the email says, once, and tells what came of it. */
export function useSubscriptionLink(action: SubscriptionAction) {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const run = useTokenRunner(action, searchParams.get("list"));
  const resubscribe = useMutation(
    api.changelog.subscriptions.resubscribeByToken
  );
  const [answer, setAnswer] = useState<SubscriptionOutcome | null>(null);
  const sentTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!(token && run) || sentTokenRef.current === token) {
      return;
    }
    sentTokenRef.current = token;
    run(token)
      .then(setAnswer)
      .catch(() => setAnswer(FAILED[action]));
  }, [action, run, token]);

  /** Answers whether they are back on the list. */
  const undo = async () => {
    if (!token) {
      return false;
    }
    try {
      setAnswer(releasesConfirmed(await resubscribe({ token })));
      return true;
    } catch {
      return false;
    }
  };

  return { outcome: token && run ? answer : FAILED[action], undo };
}
