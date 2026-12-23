/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { sessionHandoffSchema } from "../../../../../sdk/src/sessions/protocol";
import type { Id } from "../../../_generated/dataModel";
import { MEMBER_A, seedSession } from "../../__tests__/session.fixtures";
import type { IntentionWorld } from "./intention.fixtures";
import {
  findContribution,
  loadDetail,
  precision,
  seedPendingChanges,
  seedSpokenPassage,
  setupIntentionWorld,
  startContinuation,
} from "./intention.fixtures";

const handoffResponse = z.object({
  files: z.array(z.object({ evidenceId: z.string(), name: z.string() })),
  handoff: sessionHandoffSchema,
});

const seedScreenshot = (world: IntentionWorld, sessionId: Id<"sessions">) =>
  world.t.run(async (ctx) =>
    ctx.db.insert("sessionEvidence", {
      atMs: 6000,
      clientKey: `evidence-${sessionId}`,
      createdAt: Date.now(),
      image: {
        bytes: 3,
        height: 800,
        storageId: await ctx.storage.store(new Blob(["png"])),
        width: 1280,
      },
      kind: "screenshot",
      organizationId: world.organizationId,
      sessionId,
      status: "available",
      trigger: "manual",
    })
  );

const handOff = (
  world: IntentionWorld,
  options: { clientKey: string; evidenceIds: string[] }
) =>
  world.a.post("/api/v1/sessions/handoffs", {
    ...options,
    proposalIds: [world.intentionId],
    sessionId: world.sessionId,
  });

const WORDS = "Est-ce que le serveur confirme vraiment ?";

/** Goes on with the intention in a second session, up to a change to accept. */
async function continueIntention(world: IntentionWorld) {
  const started = await startContinuation(world.a, {
    intentionId: world.intentionId,
    revision: 2,
  });
  const contribution = await findContribution(world.t, started);
  const segmentId = await seedSpokenPassage(world.t, {
    sessionId: contribution.sessionId,
    startMs: 5000,
    text: WORDS,
  });
  const screenshotId = await seedScreenshot(world, contribution.sessionId);
  await seedPendingChanges(world.t, {
    changes: [precision],
    contributionId: contribution._id,
    evidenceIds: [screenshotId],
    segmentId,
  });
  return { contribution, screenshotId };
}

async function continueAndAccept(
  world: IntentionWorld,
  consent: { shareWithTeam?: boolean } = {}
) {
  const continued = await continueIntention(world);
  await world.a.post("/api/v1/sessions/intentions/accept", {
    changes: [{ changeId: precision.id }],
    contributionId: continued.contribution._id,
    expectedRevision: 2,
    ...consent,
  });
  return continued;
}

const share = (world: IntentionWorld, sessionId: Id<"sessions">) =>
  world.a.post("/api/v1/sessions/update", { sessionId, visibility: "team" });

describe("handing off an intention refined across sessions", () => {
  test("exports a new revision of the same need and keeps the earlier brief", async () => {
    const world = await setupIntentionWorld();
    await handOff(world, { clientKey: "brief-1", evidenceIds: [] });
    const { screenshotId } = await continueAndAccept(world);

    const second = await handOff(world, {
      clientKey: "brief-2",
      evidenceIds: [screenshotId],
    });

    expect(second.status).toBe(200);
    const { files, handoff } = handoffResponse.parse(second.body);
    expect(files.map(({ evidenceId }) => evidenceId)).toEqual([screenshotId]);
    expect(handoff.brief).toContain(
      `Intention ${world.intentionId} (revision 3)`
    );
    expect(handoff.brief).toContain("Changed since the brief of");
    expect(handoff.brief).toContain('Continued in session "Settings"');
    expect(handoff.brief).toContain(WORDS);
    const { handoffs } = await loadDetail(world.a, world.sessionId);
    expect(
      handoffs.map(({ proposals }) =>
        proposals.map(({ id, revision }) => [id, revision])
      )
    ).toEqual(
      expect.arrayContaining([
        [[world.intentionId, 2]],
        [[world.intentionId, 3]],
      ])
    );
  });

  test("refuses evidence from a session that never contributed to the intention", async () => {
    const world = await setupIntentionWorld();
    const unrelated = await world.t.run((ctx) =>
      seedSession(ctx, {
        authorId: MEMBER_A.userId,
        organizationId: world.organizationId,
      })
    );
    const foreignScreenshot = await seedScreenshot(world, unrelated);

    const response = await handOff(world, {
      clientKey: "brief-foreign",
      evidenceIds: [foreignScreenshot],
    });

    expect(response.status).toBe(404);
  });

  test("refuses evidence from a later session until its changes are accepted", async () => {
    const world = await setupIntentionWorld();
    const { screenshotId } = await continueIntention(world);

    const response = await handOff(world, {
      clientKey: "brief-early",
      evidenceIds: [screenshotId],
    });

    expect(response.status).toBe(404);
  });
});

describe("a brief that quotes a second session, once the first is shared", () => {
  const setup = async () => {
    const world = await setupIntentionWorld();
    const { contribution, screenshotId } = await continueAndAccept(world);
    await handOff(world, { clientKey: "brief", evidenceIds: [screenshotId] });
    await share(world, world.sessionId);
    const readBy = async (client: IntentionWorld["a"]) => {
      const { handoffs } = await loadDetail(client, world.sessionId);
      return handoffs[0];
    };
    return { readBy, secondSessionId: contribution.sessionId, world };
  };

  test("stays with its author while the second session is private", async () => {
    const { readBy, world } = await setup();
    const forTeammate = await readBy(world.b);
    expect(forTeammate).toMatchObject({
      brief:
        "This brief quotes a session you can’t open. Only its author can read it.",
      evidenceIds: [],
    });
    expect(
      JSON.stringify(await loadDetail(world.b, world.sessionId))
    ).not.toContain(WORDS);
    expect((await readBy(world.a))?.brief).toContain(WORDS);
  });

  test("is for the team once they can open the second session too", async () => {
    const { readBy, secondSessionId, world } = await setup();
    await share(world, secondSessionId);
    expect((await readBy(world.b))?.brief).toContain(WORDS);
  });

  test("stays hidden after the second session was deleted", async () => {
    const { readBy, secondSessionId, world } = await setup();
    await world.a.post("/api/v1/sessions/delete", {
      sessionId: secondSessionId,
    });
    expect((await readBy(world.b))?.brief).not.toContain(WORDS);
    expect((await readBy(world.a))?.brief).toContain(WORDS);
  });

  test("stays hidden when it is from before briefs listed their sessions", async () => {
    const { readBy, secondSessionId, world } = await setup();
    await world.t.run(async (ctx) => {
      const handoff = await ctx.db.query("sessionHandoffs").unique();
      if (handoff) {
        await ctx.db.patch(handoff._id, { otherSessionIds: undefined });
      }
    });
    await share(world, secondSessionId);
    expect((await readBy(world.b))?.brief).not.toContain(WORDS);
    expect((await readBy(world.a))?.brief).toContain(WORDS);
  });

  test("a brief of the shared session alone is for the team", async () => {
    const world = await setupIntentionWorld({ visibility: "team" });
    await handOff(world, { clientKey: "brief", evidenceIds: [] });
    const { handoffs } = await loadDetail(world.b, world.sessionId);
    expect(handoffs[0]?.brief).toContain(`Intention ${world.intentionId}`);
  });
});

describe("a request made of an intention refined in a second session", () => {
  const TITLE = 'Continued in session "Settings"';

  const addToBoard = async (world: IntentionWorld): Promise<string> => {
    await world.a.post("/api/v1/sessions/proposals/feedback", {
      proposalId: world.intentionId,
    });
    const request = await world.t.run((ctx) =>
      ctx.db.query("feedback").unique()
    );
    return request?.description ?? "";
  };

  test("leaves the second session out while the team cannot open it", async () => {
    const world = await setupIntentionWorld();
    await continueAndAccept(world);
    const description = await addToBoard(world);
    expect(description).toContain(precision.value);
    expect(description).not.toContain(TITLE);
    expect(description).not.toContain(WORDS);
  });

  test("quotes the second session once the team can open it", async () => {
    const world = await setupIntentionWorld();
    const { contribution } = await continueAndAccept(world);
    await share(world, contribution.sessionId);
    const description = await addToBoard(world);
    expect(description).toContain(TITLE);
    expect(description).toContain(WORDS);
  });

  test("quotes passages of a private session that its author shared", async () => {
    const world = await setupIntentionWorld({ visibility: "team" });
    await continueAndAccept(world, { shareWithTeam: true });
    expect(await addToBoard(world)).toContain(WORDS);
  });
});
