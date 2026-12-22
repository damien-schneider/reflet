"use client";

import { useConvexAuth } from "convex/react";
import { useAtom, useSetAtom } from "jotai";
import { useEffect } from "react";
import {
  earlyPortalActionAtom,
  signInForAtom,
  waitingPortalActionAtom,
} from "@/store/portal";

/** Asks for a sign-in where it is needed, then finishes what was started. */
export function useSignInFor() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const keep = useSetAtom(earlyPortalActionAtom);
  const askThenFinish = useSetAtom(signInForAtom);
  const finish = useSetAtom(waitingPortalActionAtom);

  if (isLoading) {
    return keep;
  }
  return isAuthenticated ? finish : askThenFinish;
}

/** Once per page: takes up a tap from before we knew who it was. */
export function useEarlyAction() {
  const { isLoading } = useConvexAuth();
  const [early, setEarly] = useAtom(earlyPortalActionAtom);
  const signInFor = useSignInFor();

  useEffect(() => {
    if (early && !isLoading) {
      setEarly(null);
      signInFor(early);
    }
  }, [early, isLoading, setEarly, signInFor]);
}
