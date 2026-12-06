/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";
import { DEVTOOLS_TOKEN_IDLE_EXPIRY_MS } from "../constants";

const DEVELOPER = { _id: "user_dev", email: "dev@example.com" };

test("lists only connections that can still authenticate", async () => {
  const t = setupTest({ authUsers: [DEVELOPER] });
  await t.run(async (ctx) => {
    const now = Date.now();
    const current = await seedOrganization(ctx);
    const left = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: now,
      organizationId: current,
      role: "member",
      userId: DEVELOPER._id,
    });
    const token = (label: string, organizationId: typeof current) => ({
      createdAt: now,
      label,
      lastUsedAt: now,
      organizationId,
      tokenHash: label,
      userId: DEVELOPER._id,
    });
    await ctx.db.insert("devtoolsTokens", token("active", current));
    await ctx.db.insert("devtoolsTokens", {
      ...token("idle", current),
      lastUsedAt: now - DEVTOOLS_TOKEN_IDLE_EXPIRY_MS - 1,
    });
    await ctx.db.insert("devtoolsTokens", token("left-org", left));
  });

  const connections = await t
    .withIdentity({ sessionId: DEVELOPER._id, subject: DEVELOPER._id })
    .query(api.devtools.tokens.listMine, {});

  expect(connections.map(({ label }) => label)).toEqual(["active"]);
});
