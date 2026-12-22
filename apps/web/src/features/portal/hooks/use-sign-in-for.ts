"use client";

import { useConvexAuth } from "convex/react";
import { useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import type { PortalAction } from "@/store/portal";
import { signInForAtom, waitingPortalActionAtom } from "@/store/portal";

/**
 * Asks for a sign-in, then finishes what was started. A tap right after the
 * page opens, before we know who it is, is kept until we do.
 */
export function useSignInFor() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [early, setEarly] = useState<PortalAction | null>(null);
  const askThenFinish = useSetAtom(signInForAtom);
  const finish = useSetAtom(waitingPortalActionAtom);
  const act = isAuthenticated ? finish : askThenFinish;

  useEffect(() => {
    if (early && !isLoading) {
      setEarly(null);
      act(early);
    }
  }, [act, early, isLoading]);

  return { isKept: early !== null, signInFor: isLoading ? setEarly : act };
}
