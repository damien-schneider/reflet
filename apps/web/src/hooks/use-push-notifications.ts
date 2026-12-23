"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import { useSideQuery } from "@/hooks/use-side-query";
import type { PushSupport } from "@/lib/push-subscription";
import {
  readPushSupport,
  subscribeBrowser,
  unsubscribeBrowser,
} from "@/lib/push-subscription";

const NOT_READ_YET: PushSupport = {
  endpoint: null,
  isLoading: true,
  isSupported: false,
  permissionState: "unsupported",
  registration: null,
};

/** Runs one step with the browser. False when it did not work out. */
const attempt = async (
  name: string,
  step: () => Promise<boolean>
): Promise<boolean> => {
  try {
    return await step();
  } catch (error) {
    console.error(`[Push] ${name} failed:`, error);
    return false;
  }
};

/**
 * Push in this browser. It keeps one address for everybody who signs in on it,
 * so the server says whether that address is yours.
 */
export function usePushNotifications() {
  const [{ endpoint, registration, ...support }, setSupport] =
    useState(NOT_READ_YET);
  const { data: isYours } = useSideQuery(
    api.notifications.push_queries.isDeviceSubscribed,
    endpoint ? { endpoint } : "skip"
  );
  const saveKeys = useMutation(api.notifications.push_queries.subscribe);
  const forget = useMutation(api.notifications.push_queries.unsubscribe);
  const change = (changed: Partial<PushSupport>) =>
    setSupport((current) => ({ ...current, ...changed }));

  useEffect(() => {
    let isOpen = true;
    readPushSupport().then((found) => {
      if (isOpen) {
        setSupport(found);
      }
    });
    return () => {
      isOpen = false;
    };
  }, []);

  const subscribe = () =>
    attempt("Subscribe", async () => {
      if (!registration) {
        return false;
      }
      const permissionState = await Notification.requestPermission();
      change({ permissionState });
      const keys =
        permissionState === "granted"
          ? await subscribeBrowser(registration)
          : null;
      if (!keys) {
        return false;
      }
      await saveKeys({ ...keys, userAgent: navigator.userAgent });
      change({ endpoint: keys.endpoint });
      return true;
    });

  const unsubscribe = () =>
    attempt("Unsubscribe", async () => {
      if (!registration) {
        return false;
      }
      const former = await unsubscribeBrowser(registration);
      if (former) {
        await forget({ endpoint: former });
      }
      change({ endpoint: null });
      return true;
    });

  return {
    ...support,
    isLoading:
      support.isLoading || (endpoint !== null && isYours === undefined),
    isSubscribed: isYours ?? false,
    subscribe,
    unsubscribe,
  };
}
