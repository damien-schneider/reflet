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

/** What Ada leaves behind, and what is not hers. */
const leaveTraces = () => {
  window.sessionStorage.setItem("reflet:request-drafts", '{"dark":"Private"}');
  window.sessionStorage.setItem("reflet:contact-drafts", '{"acme":"Private"}');
  window.localStorage.setItem("reflet_portal_action", "{}");
  window.localStorage.setItem("reflet:single-keys", "false");
};

const signOut = () => renderHook(useSignOut).result.current();

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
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

  it("leaves none of this person’s words for the next one", async () => {
    leaveTraces();
    expect(await signOut()).toBe(true);
    expect({ ...window.sessionStorage }).toEqual({});
    expect({ ...window.localStorage }).toEqual({
      "reflet:single-keys": "false",
    });
  });

  it("keeps everything while they stay signed in", async () => {
    leaveTraces();
    authClient.signOut.mockResolvedValue(refused({ status: 500 }));
    expect(await signOut()).toBe(false);
    expect(window.sessionStorage).toHaveLength(2);
    expect(window.localStorage).toHaveLength(2);
  });
});
