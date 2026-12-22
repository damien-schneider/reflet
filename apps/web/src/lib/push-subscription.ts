import { env } from "@reflet/env/web";

const decodeKey = (base64Url: string): Uint8Array<ArrayBuffer> => {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
};

export interface PushKeys {
  auth: string;
  endpoint: string;
  p256dh: string;
}

/** Subscribes this browser. Null when it hands back no usable keys. */
export const subscribeBrowser = async (
  registration: ServiceWorkerRegistration
): Promise<PushKeys | null> => {
  const subscription = await registration.pushManager.subscribe({
    applicationServerKey: decodeKey(env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
    userVisibleOnly: true,
  });
  const { endpoint, keys } = subscription.toJSON();
  const p256dh = keys?.p256dh;
  const auth = keys?.auth;
  return endpoint && p256dh && auth ? { auth, endpoint, p256dh } : null;
};

/** The address that stops getting notifications, if there was one. */
export const unsubscribeBrowser = async (
  registration: ServiceWorkerRegistration
): Promise<string | null> => {
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    return null;
  }
  await subscription.unsubscribe();
  return subscription.endpoint;
};

export interface PushSupport {
  isLoading: boolean;
  isSubscribed: boolean;
  isSupported: boolean;
  permissionState: NotificationPermission | "unsupported";
  registration: ServiceWorkerRegistration | null;
}

const isPushSupported = (): boolean =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

/** What this browser can do, and whether it already gets notifications. */
export const readPushSupport = async (): Promise<PushSupport> => {
  if (!isPushSupported()) {
    return {
      isLoading: false,
      isSubscribed: false,
      isSupported: false,
      permissionState: "unsupported",
      registration: null,
    };
  }
  const known = {
    isLoading: false,
    isSupported: true,
    permissionState: Notification.permission,
  };
  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    return { ...known, isSubscribed: Boolean(subscription), registration };
  } catch (error) {
    console.error("[Push] Service worker registration failed:", error);
    return { ...known, isSubscribed: false, registration: null };
  }
};
