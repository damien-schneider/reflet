"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import type { PushSupport } from "@/lib/push-subscription";
import {
  readPushSupport,
  subscribeBrowser,
  unsubscribeBrowser,
} from "@/lib/push-subscription";

const NOT_READ_YET: PushSupport = {
  isLoading: true,
  isSubscribed: false,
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

export function usePushNotifications() {
  const [{ registration, ...support }, setSupport] = useState(NOT_READ_YET);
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
      change({ isSubscribed: true });
      return true;
    });

  const unsubscribe = () =>
    attempt("Unsubscribe", async () => {
      if (!registration) {
        return false;
      }
      const endpoint = await unsubscribeBrowser(registration);
      if (endpoint) {
        await forget({ endpoint });
      }
      change({ isSubscribed: false });
      return true;
    });

  return { ...support, subscribe, unsubscribe };
}
