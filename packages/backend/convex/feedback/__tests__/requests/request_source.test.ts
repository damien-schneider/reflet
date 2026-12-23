/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { hashSecretKey } from "../../api_auth";
import { requestDoc, setupWorkspace } from "../workspace.fixtures";

const PUBLIC_KEY = "fb_pub_source";
const SECRET_KEY = "fb_sec_source";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const secretKeyHash = await hashSecretKey(SECRET_KEY);
  await t.run((ctx) =>
    ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Widget",
      organizationId,
      publicKey: PUBLIC_KEY,
      secretKeyHash,
    })
  );
  const send = async (extra: object, key = PUBLIC_KEY) => {
    const response = await t.fetch("/api/v1/feedback/create", {
      body: JSON.stringify({
        description: "The button does nothing",
        title: "Export is broken",
        ...extra,
      }),
      headers: { Authorization: `Bearer ${key}` },
      method: "POST",
    });
    expect(response.status).toBe(201);
    const { feedbackId }: { feedbackId: Id<"feedback"> } =
      await response.json();
    return await requestDoc(t, feedbackId);
  };
  return { ...workspace, send };
};

test("a report from the widget says so, whichever widget sent it", async () => {
  const { member, organizationId, send } = await setup();
  expect((await send({ source: "widget" })).source).toBe("widget");
  expect((await send({ context: { sdkVersion: "0.4.1" } })).source).toBe(
    "widget"
  );
  const rows = await member.query(api.feedback.list.listByOrganization, {
    organizationId,
  });
  expect(rows.map((row) => row.askedFrom)).toEqual(["widget", "widget"]);
});

test("other clients stay API clients, whatever they call themselves", async () => {
  const { send } = await setup();
  expect((await send({})).source).toBe("api");
  expect((await send({ source: "zapier" })).source).toBe("api");
  expect((await send({ source: "widget" }, SECRET_KEY)).source).toBe("api");
});

test("a new request starts with its counters", async () => {
  const { send } = await setup();
  expect(await send({})).toMatchObject({
    downvoteCount: 0,
    upvoteCount: 0,
    voteCount: 0,
  });
});
