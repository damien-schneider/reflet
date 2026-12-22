/// <reference types="vite/client" />

import { afterEach, expect, test, vi } from "vitest";
import { hashSecretKey } from "../../feedback/api_auth";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const SECRET_KEY = "fb_sec_agent";
const NOW = 1_800_000_000_000;

afterEach(() => {
  vi.restoreAllMocks();
});

test("an admin request has noted when the key was used by the time it answers", async () => {
  vi.spyOn(Date, "now").mockReturnValue(NOW);
  const t = setupTest();
  const apiKeyId = await t.run(async (ctx) =>
    ctx.db.insert("organizationApiKeys", {
      createdAt: 1,
      isActive: true,
      name: "Agent",
      organizationId: await seedOrganization(ctx),
      publicKey: "fb_pub_agent",
      secretKeyHash: await hashSecretKey(SECRET_KEY),
    })
  );

  const response = await t.fetch("/api/v1/admin/tags", {
    headers: { Authorization: `Bearer ${SECRET_KEY}` },
  });

  expect(response.status).toBe(200);
  const key = await t.run((ctx) => ctx.db.get(apiKeyId));
  expect(key?.lastUsedAt).toBe(NOW);
});
