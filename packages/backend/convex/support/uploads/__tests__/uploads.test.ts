/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  GUEST,
  GUEST_CREDENTIAL,
  MEMBER,
  OUTSIDER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";

stubSupportResendKeyForFile();

const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0,
]);
const HTML_BYTES = new TextEncoder().encode("<script>alert(1)</script>");
const UPLOAD_WINDOW_MS = 30 * 60 * 1000;

type Team = Awaited<ReturnType<typeof setupSupportTeam>>;

const upload = (
  team: Team,
  file: { bytes?: Uint8Array<ArrayBuffer>; type?: string } = {}
) =>
  team.t.run((ctx) =>
    ctx.storage.store(
      new Blob([file.bytes ?? PNG_BYTES], { type: file.type ?? "image/png" })
    )
  );

const listAsAdmin = (team: Team, conversationId: Id<"supportConversations">) =>
  team.as(ADMIN).query(api.support.messages.list, { conversationId });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("files on messages", () => {
  test("a team reply carries its files, without needing any words", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const storageId = await upload(team);

    await team.as(ADMIN).mutation(api.support.messages.send, {
      attachments: [{ filename: "steps.png", storageId }],
      body: "",
      conversationId,
    });

    const seenByGuest = await team.t.query(api.support.messages.list, {
      conversationId,
      credential: GUEST_CREDENTIAL,
    });
    expect(seenByGuest.at(-1)?.attachments).toMatchObject([
      {
        contentType: "image/png",
        filename: "steps.png",
        size: PNG_BYTES.length,
        url: expect.any(String),
      },
    ]);
    expect(
      (await team.readConversation(conversationId)).lastMessagePreview
    ).toBe("steps.png");
  });

  test("a customer can attach files to a first message and to an answer", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.t.mutation(
      api.support.conversations.create,
      {
        attachments: [{ filename: "bug.png", storageId: await upload(team) }],
        guestEmail: GUEST.email,
        guestId: GUEST.id,
        initialMessage: "See the picture",
        organizationId: team.organizationId,
      }
    );
    await team.t.mutation(api.support.messages.send, {
      attachments: [{ filename: "more.png", storageId: await upload(team) }],
      body: "And this",
      conversationId,
      credential: GUEST_CREDENTIAL,
    });

    const messages = await listAsAdmin(team, conversationId);
    expect(
      messages.map((message) => message.attachments.map((f) => f.filename))
    ).toEqual([["bug.png"], ["more.png"]]);
  });

  test("the reply email names the files", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const messageId = await team.as(ADMIN).mutation(api.support.messages.send, {
      attachments: [{ filename: "steps.png", storageId: await upload(team) }],
      body: "Here you go",
      conversationId,
    });
    expect(
      await team.t.query(internal.support.email.outbound.getDeliveryContext, {
        messageId,
      })
    ).toMatchObject({ attachmentNames: ["steps.png"], body: "Here you go" });
  });

  test("refuses other types, large files, old uploads and files already used", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const send = (storageIds: Id<"_storage">[]) =>
      team.as(ADMIN).mutation(api.support.messages.send, {
        attachments: storageIds.map((storageId) => ({
          filename: "file",
          storageId,
        })),
        body: "Hi",
        conversationId,
      });

    await expect(
      send([await upload(team, { type: "text/html" })])
    ).rejects.toThrow("Only PNG");
    await expect(
      send([
        await upload(team, { bytes: new Uint8Array(10 * 1024 * 1024 + 1) }),
      ])
    ).rejects.toThrow("10 MB");

    const used = await upload(team);
    await expect(send([used, used])).rejects.toThrow("attached twice");
    await send([used]);
    await expect(send([used])).rejects.toThrow("no longer available");

    const tooMany = await Promise.all(
      Array.from({ length: 11 }, () => upload(team))
    );
    await expect(send(tooMany)).rejects.toThrow("up to 10");

    const old = await upload(team);
    vi.advanceTimersByTime(UPLOAD_WINDOW_MS + 1000);
    await expect(send([old])).rejects.toThrow("no longer available");
  });

  test("a file whose bytes don’t match its type is removed", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const honest = await upload(team);
    const disguised = await upload(team, { bytes: HTML_BYTES });
    await team.as(ADMIN).mutation(api.support.messages.send, {
      attachments: [
        { filename: "real.png", storageId: honest },
        { filename: "fake.png", storageId: disguised },
      ],
      body: "Two files",
      conversationId,
    });

    const [, sent] = await listAsAdmin(team, conversationId);
    for (const { id } of sent?.attachments ?? []) {
      await team.t.action(internal.support.uploads.verify.verifyAttachment, {
        attachmentId: id,
      });
    }

    const [, checked] = await listAsAdmin(team, conversationId);
    expect(checked?.attachments).toMatchObject([
      { filename: "real.png", url: expect.any(String) },
      { filename: "fake.png", skipped: "unsupported_type", url: null },
    ]);
    expect(await team.t.run((ctx) => ctx.db.system.get(disguised))).toBeNull();
  });
});

describe("upload permission", () => {
  test("is for the people in the conversation, or those who may start one", async () => {
    const team = await setupSupportTeam();
    const { organizationId } = team;
    const conversationId = await team.openCustomerConversation();
    const request = api.support.uploads.mutations.generateUploadUrl;

    for (const user of [ADMIN, CUSTOMER]) {
      expect(
        await team.as(user).mutation(request, {
          conversationId,
          organizationId,
        })
      ).toEqual(expect.any(String));
    }
    for (const user of [MEMBER, OUTSIDER]) {
      await expect(
        team.as(user).mutation(request, { conversationId, organizationId })
      ).rejects.toThrow("can’t open this conversation");
    }
    expect(
      await team.t.mutation(request, {
        credential: GUEST_CREDENTIAL,
        organizationId,
      })
    ).toEqual(expect.any(String));
    await expect(team.t.mutation(request, { organizationId })).rejects.toThrow(
      "can’t attach files"
    );
    await expect(
      team.t.mutation(request, {
        credential: { guestId: "not-a-uuid", kind: "guest" },
        organizationId,
      })
    ).rejects.toThrow("can’t attach files");
  });

  test("is refused to newcomers while support is off", async () => {
    const team = await setupSupportTeam();
    await team.t.run((ctx) =>
      ctx.db.patch(team.organizationId, { supportEnabled: false })
    );
    await expect(
      team.t.mutation(api.support.uploads.mutations.generateUploadUrl, {
        credential: GUEST_CREDENTIAL,
        organizationId: team.organizationId,
      })
    ).rejects.toThrow("doesn’t answer messages here");
  });

  test("runs out for one sender", async () => {
    const team = await setupSupportTeam();
    const request = () =>
      team.t.mutation(api.support.uploads.mutations.generateUploadUrl, {
        credential: GUEST_CREDENTIAL,
        organizationId: team.organizationId,
      });
    for (let attempt = 0; attempt < 20; attempt++) {
      await request();
    }
    await expect(request()).rejects.toThrow(/RateLimited/);
  });
});
