"use client";

import { useConvexAuth } from "convex/react";
import { useAtom, useSetAtom } from "jotai";
import { useEffect } from "react";
import { keptPortalActionAtom, signInForAtom } from "@/store/portal";

/**
 * Asks for a sign-in where it is needed, then finishes what was started.
 * While we do not know who it is yet, the action is kept.
 */
export function useSignInFor() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const keep = useSetAtom(keptPortalActionAtom);
  const askThenFinish = useSetAtom(signInForAtom);
  return isAuthenticated || isLoading ? keep : askThenFinish;
}

/** Once per page: a tap from before we knew who it was asks a visitor in. */
export function useEarlyAction() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [kept, setKept] = useAtom(keptPortalActionAtom);
  const askThenFinish = useSetAtom(signInForAtom);
  const isVisitor = !(isAuthenticated || isLoading);

  useEffect(() => {
    if (kept && isVisitor) {
      setKept(null);
      askThenFinish(kept);
    }
  }, [askThenFinish, isVisitor, kept, setKept]);
}
