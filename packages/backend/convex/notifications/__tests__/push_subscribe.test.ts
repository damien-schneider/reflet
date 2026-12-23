/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { setupTest } from "../../test.helpers";

const ALICE = { _id: "user_alice", email: "alice@example.com" };
const BOB = { _id: "user_bob", email: "bob@example.com" };
const FCM_ENDPOINT = "https://fcm.googleapis.com/fcm/send/alice-token";

const keys = { auth: "auth-key", p256dh: "p256dh-key" };

const setup = () => {
  const t = setupTest({ authUsers: [ALICE, BOB] });
  const as = (user: typeof ALICE) =>
    t.withIdentity({ sessionId: user._id, subject: user._id });
  const subscribe = (user: typeof ALICE) =>
    as(user).mutation(api.notifications.push_queries.subscribe, {
      ...keys,
      endpoint: FCM_ENDPOINT,
    });
  const isOn = (user: typeof ALICE) =>
    as(user).query(api.notifications.push_queries.isDeviceSubscribed, {
      endpoint: FCM_ENDPOINT,
    });
  return { as, isOn, subscribe, t };
};

describe("push subscribe", () => {
  test.each([
    "http://fcm.googleapis.com/fcm/send/x",
    "https://169.254.169.254/latest/meta-data",
    "https://fcm.googleapis.com.attacker.example/x",
    "https://fcm.googleapis.com:8443/x",
    "not a url",
  ])("rejects non-push-service endpoint %s", async (endpoint) => {
    const { as } = setup();
    await expect(
      as(BOB).mutation(api.notifications.push_queries.subscribe, {
        ...keys,
        endpoint,
      })
    ).rejects.toThrow("can’t send messages to this browser");
  });

  test("accepts known push services", async () => {
    const { as } = setup();
    for (const endpoint of [
      FCM_ENDPOINT,
      "https://updates.push.services.mozilla.com/wpush/v2/x",
      "https://web.push.apple.com/x",
      "https://wns2-par02p.notify.windows.com/w/?token=x",
    ]) {
      await as(ALICE).mutation(api.notifications.push_queries.subscribe, {
        ...keys,
        endpoint,
      });
    }
    const subscriptions = await as(ALICE).query(
      api.notifications.push_queries.getUserSubscriptions,
      {}
    );
    expect(subscriptions).toHaveLength(4);
  });

  test("a browser belongs to whoever is signed in there now", async () => {
    const { as, isOn, subscribe } = setup();
    await subscribe(ALICE);
    expect(await isOn(ALICE)).toBe(true);
    expect(await isOn(BOB)).toBe(false);

    await subscribe(BOB);

    expect(await isOn(ALICE)).toBe(false);
    expect(await isOn(BOB)).toBe(true);
    expect(
      await as(ALICE).query(
        api.notifications.push_queries.getUserSubscriptions,
        {}
      )
    ).toEqual([]);
  });

  test("the browser can take itself off the list, also after the session ended", async () => {
    const { as, isOn, subscribe, t } = setup();
    const { unsubscribe } = api.notifications.push_queries;
    const endpoint = FCM_ENDPOINT;

    await subscribe(ALICE);
    await as(ALICE).mutation(unsubscribe, { endpoint });
    expect(await isOn(ALICE)).toBe(false);

    await subscribe(ALICE);
    await t.mutation(unsubscribe, { endpoint });
    expect(await isOn(ALICE)).toBe(false);

    await subscribe(ALICE);
    await as(BOB).mutation(unsubscribe, { endpoint });
    expect(await isOn(ALICE)).toBe(false);
    await as(BOB).mutation(unsubscribe, { endpoint });
  });

  test("nobody is told about a browser while signed out", async () => {
    const { subscribe, t } = setup();
    await subscribe(ALICE);
    expect(
      await t.query(api.notifications.push_queries.isDeviceSubscribed, {
        endpoint: FCM_ENDPOINT,
      })
    ).toBe(false);
  });
});
