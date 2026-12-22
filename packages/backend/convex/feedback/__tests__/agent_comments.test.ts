/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import { hashSecretKey } from "../api_auth";

const MEMBER = { _id: "user_member", email: "member@example.com" };
const AGENT = "claude@laptop";
const SECRET_KEY = "fb_sec_agent";

async function setup() {
  const t = setupTest({ authUsers: [MEMBER] });
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx, {
      logo: "https://acme.example/logo.png",
    });
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "member",
      userId: MEMBER._id,
    });
    await ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "CLI",
      organizationId,
      publicKey: "fb_pub_agent",
      secretKeyHash: await hashSecretKey(SECRET_KEY),
    });
    return {
      feedbackId: await seedFeedback(ctx, organizationId),
      organizationId,
    };
  });
  const comment = (body: Record<string, string>) =>
    t.fetch("/api/v1/admin/comment/create", {
      body: JSON.stringify({ feedbackId: ids.feedbackId, ...body }),
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
      method: "POST",
    });
  const authors = async (viewer: Pick<typeof t, "query">) => {
    const comments = await viewer.query(api.feedback.comments.list, {
      feedbackId: ids.feedbackId,
    });
    return comments.map((item) => item.author);
  };
  const member = t.withIdentity({ sessionId: MEMBER._id, subject: MEMBER._id });
  return { ...ids, authors, comment, member, t };
}

describe("comments written by agents", () => {
  test("members see the name the agent gave", async () => {
    const { authors, comment, member } = await setup();
    const response = await comment({ agentName: "Codex", body: "Shipped" });
    expect(response.status).toBe(200);
    expect(await authors(member)).toEqual([{ name: "Codex" }]);
  });

  test("without a name, the agent holding the request is credited", async () => {
    const { authors, comment, feedbackId, member, organizationId, t } =
      await setup();
    await t.mutation(internal.feedback.agent_queue.claimFeedback, {
      claimedBy: AGENT,
      feedbackId,
      organizationId,
    });
    await comment({ body: "Shipped" });
    expect(await authors(member)).toEqual([{ name: AGENT }]);
  });

  test("visitors see the organization, never the agent's machine", async () => {
    const { authors, comment, feedbackId, organizationId, t } = await setup();
    await t.mutation(internal.feedback.agent_queue.claimFeedback, {
      claimedBy: AGENT,
      feedbackId,
      organizationId,
    });
    await comment({ body: "Shipped" });
    expect(await authors(t)).toEqual([
      { image: "https://acme.example/logo.png", name: "Acme" },
    ]);
  });

  test("a name that is far too long is refused", async () => {
    const { authors, comment, member } = await setup();
    const response = await comment({ agentName: "a".repeat(201), body: "Hi" });
    expect(response.status).toBe(400);
    expect(await authors(member)).toEqual([]);
  });
});
