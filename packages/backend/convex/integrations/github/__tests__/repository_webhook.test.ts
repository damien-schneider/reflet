/// <reference types="vite/client" />
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import { seedGithubConnection, seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };
const HOOK_URL = "https://api.github.com/repos/acme/app/hooks/hook-1";

/** GitHub hands out an installation token, then answers the hook DELETE with `hookStatus`. */
function stubGitHub(hookStatus: number) {
  const fetchMock = vi.fn(async (input: URL | string) =>
    String(input).includes("/access_tokens")
      ? Response.json({ expires_at: "2099-01-01T00:00:00Z", token: "tok" })
      : new Response(null, { status: hookStatus })
  );
  vi.stubGlobal("fetch", fetchMock);
  return {
    hookDeletes: () =>
      fetchMock.mock.calls.filter(([input]) => String(input) === HOOK_URL),
  };
}

async function setup() {
  const t = setupTest({ authUsers: [ADMIN] });
  const { connectionId, organizationId } = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "owner",
      userId: ADMIN._id,
    });
    return {
      connectionId: await seedGithubConnection(ctx, orgId, {
        repositoryId: "repo-1",
        webhookId: "hook-1",
      }),
      organizationId: orgId,
    };
  });
  const admin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });
  const connection = () => t.run((ctx) => ctx.db.get(connectionId));
  return { admin, connection, connectionId, organizationId, t };
}

describe("Reflet's webhook on the GitHub repository", () => {
  beforeEach(() => {
    const { privateKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      privateKeyEncoding: { format: "pem", type: "pkcs8" },
      publicKeyEncoding: { format: "pem", type: "spki" },
    });
    vi.stubEnv("GITHUB_APP_ID", "1");
    vi.stubEnv("GITHUB_APP_PRIVATE_KEY", privateKey);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test.each([204, 404])(
    "disconnecting deletes it on GitHub (answer %i counts as gone)",
    async (hookStatus) => {
      const { admin, connection, organizationId } = await setup();
      const github = stubGitHub(hookStatus);

      const result = await admin.action(
        api.integrations.github.client_actions.disconnect,
        { organizationId }
      );

      expect(github.hookDeletes()).toHaveLength(1);
      expect(result.webhookCleanupError).toBeUndefined();
      expect(await connection()).toBeNull();
    }
  );

  test("when GitHub refuses, disconnect still happens and the admin learns what to delete", async () => {
    const { admin, connection, organizationId } = await setup();
    stubGitHub(403);

    const result = await admin.action(
      api.integrations.github.client_actions.disconnect,
      { organizationId }
    );

    expect(result.webhookCleanupError).toContain("acme/app");
    expect(result.webhookCleanupError).toContain("Settings → Webhooks");
    expect(await connection()).toBeNull();
  });

  test("a failed removal after a repository switch is kept on the connection until dismissed", async () => {
    const { admin, connection, connectionId, organizationId, t } =
      await setup();
    stubGitHub(500);

    await t.action(
      internal.integrations.github.webhook_actions.removeReplacedWebhook,
      {
        connectionId,
        installationId: "install-1",
        repositoryFullName: "acme/app",
        webhookId: "hook-1",
      }
    );
    const failed = await connection();
    await admin.mutation(
      api.integrations.github.mutations.dismissWebhookCleanupError,
      { organizationId }
    );

    expect(failed?.webhookCleanupError).toContain("acme/app");
    expect((await connection())?.webhookCleanupError).toBeUndefined();
  });
});
