import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSignOut } from "@/features/auth/hooks/use-sign-out";
import {
  authClient,
  refused,
  resetAuthClient,
} from "@/testing/fake-auth-client";
import { answer, refuse, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const { unsubscribe } = api.notifications.push_queries;
const ENDPOINT = "https://push.example.com/1";

const giveBrowserPush = (endpoint: string | null) => {
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", { permission: "granted" });
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      getRegistration: async () => ({
        pushManager: {
          getSubscription: async () => (endpoint ? { endpoint } : null),
        },
      }),
    },
  });
};

const signOut = () => renderHook(useSignOut).result.current();

beforeEach(() => {
  resetConvex();
  resetAuthClient();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("useSignOut", () => {
  it("takes this browser off the list, so the next person gets nothing", async () => {
    giveBrowserPush(ENDPOINT);
    expect(await signOut()).toBe(true);
    expect(sentTo(unsubscribe)).toEqual([{ endpoint: ENDPOINT }]);
    expect(authClient.signOut).toHaveBeenCalledOnce();
  });

  it("sends nothing about a browser that never had push", async () => {
    giveBrowserPush(null);
    expect(await signOut()).toBe(true);
    expect(sentTo(unsubscribe)).toEqual([]);
  });

  it("signs out even when the browser stays on the list", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    giveBrowserPush(ENDPOINT);
    refuse(unsubscribe);
    expect(await signOut()).toBe(true);
  });

  it("does not wait for the list when nobody could be signed out", async () => {
    const said = vi.spyOn(toast, "error");
    giveBrowserPush(ENDPOINT);
    answer(unsubscribe, () => new Promise<null>(() => undefined));
    authClient.signOut.mockResolvedValue(refused({ status: 500 }));
    expect(await signOut()).toBe(false);
    expect(said).toHaveBeenCalledOnce();
  });
});
