/// <reference types="vite/client" />
import type { Validator } from "convex/values";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import schema from "../../schema";
import { seedSession } from "../../sessions/__tests__/session.fixtures";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const START = Date.UTC(2026, 5, 1);
const PERSON = { _id: "user_person", email: "person@example.com" };

type StorageId = Id<"_storage">;

/** Every place of a document that holds the id of a stored file. */
const storageFields = (
  validator: Validator<unknown, "optional" | "required", string>,
  path: string
): string[] => {
  switch (validator.kind) {
    case "id":
      return validator.tableName === "_storage" ? [path] : [];
    case "object":
      return Object.entries(validator.fields).flatMap(([name, field]) =>
        storageFields(field, `${path}.${name}`)
      );
    case "array":
      return storageFields(validator.element, path);
    case "record":
      return storageFields(validator.value, path);
    case "union":
      return validator.members.flatMap((member) => storageFields(member, path));
    default:
      return [];
  }
};

const seedSessionFor = async (ctx: MutationCtx) => {
  const organizationId = await seedOrganization(ctx);
  const sessionId = await seedSession(ctx, {
    authorId: PERSON._id,
    organizationId,
  });
  return { organizationId, sessionId };
};

const seedScreenshot = async (
  ctx: MutationCtx,
  files: { annotatedStorageId?: StorageId; storageId: StorageId }
) => {
  const organizationId = await seedOrganization(ctx);
  await ctx.db.insert("feedbackScreenshots", {
    captureSource: "upload",
    createdAt: START,
    feedbackId: await seedFeedback(ctx, organizationId),
    filename: "screen.png",
    mimeType: "image/png",
    organizationId,
    size: 1,
    ...files,
  });
};

/** One way to use a file for each field of the schema that can hold one. */
const uses: Record<
  string,
  (ctx: MutationCtx, storageId: StorageId) => Promise<unknown>
> = {
  "feedbackScreenshots.annotatedStorageId": async (ctx, annotatedStorageId) =>
    await seedScreenshot(ctx, {
      annotatedStorageId,
      storageId: await ctx.storage.store(new Blob(["original"])),
    }),
  "feedbackScreenshots.storageId": (ctx, storageId) =>
    seedScreenshot(ctx, { storageId }),
  "organizations.portalSettings.coverStorageId": (ctx, coverStorageId) =>
    seedOrganization(ctx, { portalSettings: { coverStorageId } }),
  "publicFiles.storageId": (ctx, storageId) =>
    ctx.db.insert("publicFiles", { storageId, url: "https://files.test/1" }),
  "sessionEvidence.image.storageId": async (ctx, storageId) =>
    await ctx.db.insert("sessionEvidence", {
      atMs: 0,
      clientKey: "evidence",
      createdAt: START,
      image: { bytes: 1, height: 1, storageId, width: 1 },
      kind: "screenshot",
      status: "available",
      trigger: "manual",
      ...(await seedSessionFor(ctx)),
    }),
  "sessionSegments.audio.storageId": async (ctx, storageId) =>
    await ctx.db.insert("sessionSegments", {
      audio: { bytes: 1, expiresAt: START + DAY, storageId },
      clientKey: "segment",
      createdAt: START,
      endMs: 1,
      revision: 1,
      source: "voice",
      startMs: 0,
      text: "",
      textOrigin: "transcription",
      transcription: { attempts: 0, state: "pending", updatedAt: START },
      updatedAt: START,
      ...(await seedSessionFor(ctx)),
    }),
  "supportAttachments.file.storageId": async (ctx, storageId) => {
    const conversationId = await ctx.db.insert("supportConversations", {
      adminUnreadCount: 0,
      createdAt: START,
      lastMessageAt: START,
      organizationId: await seedOrganization(ctx),
      status: "open",
      updatedAt: START,
      userId: PERSON._id,
      userUnreadCount: 0,
    });
    const messageId = await ctx.db.insert("supportMessages", {
      body: "See the file",
      conversationId,
      createdAt: START,
      isRead: false,
      senderId: PERSON._id,
      senderType: "user",
    });
    return await ctx.db.insert("supportAttachments", {
      contentType: "image/png",
      conversationId,
      file: { kind: "stored", storageId },
      filename: "screen.png",
      messageId,
      size: 1,
    });
  },
};

const setup = async () => {
  const t = setupTest({ authUsers: [PERSON] });
  const store = () => t.run((ctx) => ctx.storage.store(new Blob(["file"])));
  const exists = (id: StorageId) =>
    t.run(async (ctx) => (await ctx.db.system.get(id)) !== null);
  const sweep = async () => {
    await t.mutation(internal.uploads.sweep.removeUnusedFiles, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);
  };
  const olderFile = await store();
  vi.setSystemTime(START + HOUR);
  await sweep();
  vi.setSystemTime(START + 2 * HOUR);
  return { exists, olderFile, store, sweep, t };
};

beforeEach(() => {
  vi.useFakeTimers({ now: START });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("files nobody attached", () => {
  test("go away after a day, not before", async () => {
    const { exists, store, sweep } = await setup();
    const forgotten = await store();

    vi.setSystemTime(START + DAY);
    await sweep();
    expect(await exists(forgotten)).toBe(true);

    vi.setSystemTime(START + DAY + 3 * HOUR);
    await sweep();
    expect(await exists(forgotten)).toBe(false);
  });

  test("stay when they are from before the first look, as any text may show them", async () => {
    const { exists, olderFile, sweep } = await setup();
    vi.setSystemTime(START + 30 * DAY);
    await sweep();
    expect(await exists(olderFile)).toBe(true);
  });

  test("stay when their address was handed out", async () => {
    const { exists, store, sweep, t } = await setup();
    const storageId = await store();
    const url = await t
      .withIdentity({ sessionId: PERSON._id, subject: PERSON._id })
      .mutation(api.storage.getStorageUrl, { storageId });
    expect(url).not.toBeNull();

    vi.setSystemTime(START + 3 * DAY);
    await sweep();
    expect(await exists(storageId)).toBe(true);
  });

  test("are all found, however many there are", async () => {
    const { store, sweep, t } = await setup();
    const kept = await store();
    await t.run((ctx) => seedScreenshot(ctx, { storageId: kept }));
    for (let index = 0; index < 230; index++) {
      await store();
    }

    vi.setSystemTime(START + 3 * DAY);
    await sweep();

    const left = await t.run((ctx) =>
      ctx.db.system.query("_storage").collect()
    );
    // The one in use, and the one from before the first look.
    expect(left).toHaveLength(2);
    expect(left.map(({ _id }) => _id)).toContain(kept);
  });
});

describe("files something uses", () => {
  test("every field of the schema that holds a file has a case below", () => {
    const fields = Object.entries(schema.tables).flatMap(
      ([table, { validator }]) => storageFields(validator, table)
    );
    expect(fields.sort()).toEqual(Object.keys(uses).sort());
  });

  test.each(Object.entries(uses))("stay for %s", async (_field, use) => {
    const { exists, store, sweep, t } = await setup();
    const storageId = await store();
    const forgotten = await store();
    await t.run(async (ctx) => {
      await use(ctx, storageId);
    });

    vi.setSystemTime(START + 3 * DAY);
    await sweep();

    expect(await exists(storageId)).toBe(true);
    expect(await exists(forgotten)).toBe(false);
  });
});
