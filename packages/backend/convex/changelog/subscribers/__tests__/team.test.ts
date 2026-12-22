/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };
const READER = {
  _id: "user_reader",
  email: "reader@example.com",
  name: "Ada Reader",
};

const setup = async () => {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OUTSIDER, READER] });
  const { organizationId, otherOrganizationId } = await t.run(async (ctx) => {
    const own = await seedOrganization(ctx);
    const other = await seedOrganization(ctx, { slug: "other" });
    for (const member of [
      { organizationId: own, role: "admin" as const, userId: ADMIN._id },
      { organizationId: own, role: "member" as const, userId: MEMBER._id },
      { organizationId: other, role: "admin" as const, userId: OUTSIDER._id },
    ]) {
      await ctx.db.insert("organizationMembers", {
        ...member,
        createdAt: Date.now(),
      });
    }
    return { organizationId: own, otherOrganizationId: other };
  });
  const as = ({ _id }: { _id: string }) =>
    t.withIdentity({ sessionId: _id, subject: _id });
  const subscriber = (overrides: Partial<Doc<"changelogSubscribers">>) =>
    t.run((ctx) =>
      ctx.db.insert("changelogSubscribers", {
        organizationId,
        subscribedAt: 1,
        unsubscribeToken: crypto.randomUUID(),
        ...overrides,
      })
    );
  const list = async (user: { _id: string }, search?: string) => {
    const { page } = await as(user).query(api.changelog.subscribers.team.list, {
      organizationId,
      paginationOpts: { cursor: null, numItems: 50 },
      search,
    });
    return page;
  };
  return { as, list, otherOrganizationId, subscriber, t };
};

describe("the subscribers an admin sees", () => {
  test("are the ones of the workspace, with those still to confirm", async () => {
    const { list, otherOrganizationId, subscriber } = await setup();
    const account = await subscriber({ userId: READER._id });
    const waiting = await subscriber({
      confirmationToken: "token",
      email: "bo@example.com",
    });
    await subscriber({ email: "left@example.com", unsubscribedAt: 1 });
    await subscriber({
      email: "elsewhere@example.com",
      organizationId: otherOrganizationId,
    });

    expect(await list(ADMIN)).toEqual([
      {
        email: "bo@example.com",
        id: waiting,
        image: null,
        name: null,
        state: "waiting",
        subscribedAt: 1,
      },
      {
        email: READER.email,
        id: account,
        image: null,
        name: READER.name,
        state: "confirmed",
        subscribedAt: 1,
      },
    ]);
    expect(await list(ADMIN, "ada")).toMatchObject([{ id: account }]);
  });

  test.each([MEMBER, OUTSIDER])("are hidden from $_id", async (user) => {
    const { as, list, subscriber } = await setup();
    const id = await subscriber({ email: "bo@example.com" });

    await expect(list(user)).rejects.toThrow();
    await expect(
      as(user).mutation(api.changelog.subscribers.team.remove, { id })
    ).rejects.toThrow();
  });

  test("are removed whatever the way they subscribed", async () => {
    const { as, list, subscriber } = await setup();
    await subscriber({ userId: READER._id });
    const id = await subscriber({ email: READER.email });
    await subscriber({ email: "bo@example.com" });

    await as(ADMIN).mutation(api.changelog.subscribers.team.remove, { id });

    expect(await list(ADMIN)).toMatchObject([{ email: "bo@example.com" }]);
  });
});
