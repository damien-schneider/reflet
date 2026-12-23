import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@reflet/env/web", () => ({
  env: { NEXT_PUBLIC_VAPID_PUBLIC_KEY: "AQID-_8" },
}));
vi.mock("convex/react", () => import("@/testing/fake-convex"));

import { usePushNotifications } from "@/hooks/use-push-notifications";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";

const server = api.notifications.push_queries;
const subscription = {
  endpoint: "https://push.example.com/1",
  toJSON: () => ({
    endpoint: "https://push.example.com/1",
    keys: { auth: "auth", p256dh: "key" },
  }),
  unsubscribe: vi.fn(async () => true),
};
const pushManager = {
  getSubscription: vi.fn(async (): Promise<typeof subscription | null> => null),
  subscribe: vi.fn(
    async (_options: { applicationServerKey: Uint8Array }) => subscription
  ),
};
const requestPermission = vi.fn(async () => "granted");

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  pushManager.getSubscription.mockResolvedValue(null);
  requestPermission.mockResolvedValue("granted");
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", { permission: "default", requestPermission });
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      ready: Promise.resolve(),
      register: vi.fn(async () => ({ pushManager })),
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "serviceWorker");
});

const open = async () => {
  const { result } = renderHook(() => usePushNotifications());
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  return result;
};

describe("usePushNotifications", () => {
  it("says so when the browser has no push", async () => {
    Reflect.deleteProperty(navigator, "serviceWorker");
    const result = await open();
    expect(result.current).toMatchObject({
      isSupported: false,
      permissionState: "unsupported",
    });
  });

  it("saves the keys of this browser with the decoded server key", async () => {
    const result = await open();
    await act(async () => {
      expect(await result.current.subscribe()).toBe(true);
    });
    expect(
      Array.from(
        pushManager.subscribe.mock.calls[0]?.[0].applicationServerKey ?? []
      )
    ).toEqual([1, 2, 3, 251, 255]);
    expect(sentTo(server.subscribe)).toEqual([
      {
        auth: "auth",
        endpoint: "https://push.example.com/1",
        p256dh: "key",
        userAgent: navigator.userAgent,
      },
    ]);
    expect(result.current.isLoading).toBe(true);
    answer(server.isDeviceSubscribed, true);
    expect(result.current).toMatchObject({
      isLoading: false,
      isSubscribed: true,
    });
  });

  it("is off for you while the browser belongs to somebody else", async () => {
    pushManager.getSubscription.mockResolvedValue(subscription);
    answer(server.isDeviceSubscribed, false);
    const result = await open();
    expect(result.current.isSubscribed).toBe(false);
    await act(async () => {
      expect(await result.current.subscribe()).toBe(true);
    });
    expect(sentTo(server.subscribe)).toMatchObject([
      { endpoint: subscription.endpoint },
    ]);
  });

  it("subscribes nobody who said no", async () => {
    requestPermission.mockResolvedValue("denied");
    const result = await open();
    await act(async () => {
      expect(await result.current.subscribe()).toBe(false);
    });
    expect(result.current.permissionState).toBe("denied");
    expect(pushManager.subscribe).not.toHaveBeenCalled();
  });

  it("stops this browser and forgets its address", async () => {
    pushManager.getSubscription.mockResolvedValue(subscription);
    answer(server.isDeviceSubscribed, true);
    const result = await open();
    expect(result.current.isSubscribed).toBe(true);
    await act(async () => {
      expect(await result.current.unsubscribe()).toBe(true);
    });
    expect(subscription.unsubscribe).toHaveBeenCalledOnce();
    expect(sentTo(server.unsubscribe)).toEqual([
      { endpoint: "https://push.example.com/1" },
    ]);
    expect(result.current.isSubscribed).toBe(false);
  });
});
