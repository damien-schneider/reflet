/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import http from "../../http";
import type { Records } from "./admin_routes.fixtures";
import { ADMIN_PREFIX, setupAdminApi } from "./admin_routes.fixtures";

type Body = Record<string, unknown>;
type IdField = keyof Records;

interface AdminRoute {
  /** The rest of a body that would be accepted. */
  body?: Body;
  /** Fields that name a record, with the kind of record they name. */
  ids?: Record<string, IdField>;
}

const FEEDBACK = { feedbackId: "feedbackId" } as const;
const COMMENT = { commentId: "commentId" } as const;
const RELEASE = { releaseId: "releaseId" } as const;
const MILESTONE = { milestoneId: "milestoneId" } as const;
const SURVEY = { surveyId: "surveyId" } as const;

const POST_ROUTES: Record<string, AdminRoute> = {
  "comment/create": {
    body: { body: "Thanks" },
    ids: { ...FEEDBACK, parentId: "commentId" },
  },
  "comment/delete": { ids: COMMENT },
  "comment/mark-official": { body: { isOfficial: true }, ids: COMMENT },
  "comment/update": { body: { body: "Thank you" }, ids: COMMENT },
  "duplicate/merge": {
    ids: {
      pairId: "pairId",
      sourceFeedbackId: "feedbackId",
      targetFeedbackId: "targetFeedbackId",
    },
  },
  "duplicate/resolve": {
    body: { action: "reject" },
    ids: { pairId: "pairId" },
  },
  "feedback/assign": { ids: FEEDBACK },
  "feedback/claim": { body: { claimedBy: "bot" }, ids: FEEDBACK },
  "feedback/claim-next": { body: { claimedBy: "bot", limit: 3 } },
  "feedback/create-github-issue": { ids: FEEDBACK },
  "feedback/delete": { ids: FEEDBACK },
  "feedback/publication": { body: { state: "approved" }, ids: FEEDBACK },
  "feedback/restore": { ids: FEEDBACK },
  "feedback/set-status": { ids: { ...FEEDBACK, statusId: "statusId" } },
  "feedback/update": { body: { title: "Dark mode" }, ids: FEEDBACK },
  "feedback/update-analysis": { body: { priority: "high" }, ids: FEEDBACK },
  "feedback/update-tags": { ids: FEEDBACK },
  "invitation/cancel": { ids: { invitationId: "invitationId" } },
  "invitation/create": { body: { email: "bo@acme.test" } },
  "milestone/complete": { ids: MILESTONE },
  "milestone/create": {
    body: { color: "blue", name: "Winter", timeHorizon: "now" },
  },
  "milestone/delete": { ids: MILESTONE },
  "milestone/link-feedback": {
    body: { action: "link" },
    ids: { ...FEEDBACK, ...MILESTONE },
  },
  "milestone/update": { body: { name: "Winter" }, ids: MILESTONE },
  "organization/update": { body: { name: "Acme" } },
  "release/cancel-schedule": { ids: RELEASE },
  "release/create": { body: { title: "Winter" } },
  "release/delete": { ids: RELEASE },
  "release/link-feedback": {
    body: { action: "link" },
    ids: { ...FEEDBACK, ...RELEASE },
  },
  "release/publish": { ids: RELEASE },
  "release/schedule": {
    body: { scheduledPublishAt: Date.now() + 1_000_000 },
    ids: RELEASE,
  },
  "release/unpublish": { ids: RELEASE },
  "release/update": { body: { title: "Winter" }, ids: RELEASE },
  "screenshot/delete": { ids: { screenshotId: "screenshotId" } },
  "status/create": { body: { color: "blue", name: "Later" } },
  "status/delete": { ids: { statusId: "statusId" } },
  "status/update": { body: { name: "Later" }, ids: { statusId: "statusId" } },
  "survey/create": {
    body: { questions: [], title: "How was it?", triggerType: "manual" },
  },
  "survey/delete": { ids: SURVEY },
  "survey/duplicate": { ids: SURVEY },
  "survey/update": { body: { title: "How is it?" }, ids: SURVEY },
  "survey/update-status": { body: { status: "paused" }, ids: SURVEY },
  "tag/create": { body: { color: "blue", name: "Idea" } },
  "tag/delete": { ids: { tagId: "tagId" } },
  "tag/update": { body: { name: "Idea" }, ids: { tagId: "tagId" } },
};

const GET_ROUTES: Record<string, AdminRoute> = {
  duplicates: {},
  "feedback/next": {},
  invitations: {},
  members: {},
  milestone: { ids: { id: "milestoneId" } },
  milestones: {},
  organization: {},
  release: { ids: { id: "releaseId" } },
  releases: {},
  screenshots: { ids: FEEDBACK },
  statuses: {},
  survey: { ids: { id: "surveyId" } },
  "survey/analytics": { ids: { id: "surveyId" } },
  "survey/responses": { ids: { id: "surveyId" } },
  surveys: {},
  tags: {},
};

const registered = (method: string): string[] =>
  http
    .getRoutes()
    .filter(([path, verb]) => verb === method && path.startsWith(ADMIN_PREFIX))
    .map(([path]) => path.slice(ADMIN_PREFIX.length))
    .sort();

/** Of another table than any field asks for. */
const strangerTo = (field: IdField, records: Records): string =>
  field === "tagId" ? records.releaseId : records.tagId;

const bodyWith = (route: AdminRoute, records: Records): Body => {
  const ids = Object.entries(route.ids ?? {}).map(([name, field]) => [
    name,
    records[field],
  ]);
  return { ...route.body, ...Object.fromEntries(ids) };
};

const isClientError = (status: number): boolean =>
  status >= 400 && status < 500;

test("the tables below name every admin route", () => {
  expect(Object.keys(POST_ROUTES).sort()).toEqual(registered("POST"));
  expect(Object.keys(GET_ROUTES).sort()).toEqual(registered("GET"));
});

describe.each(Object.entries(POST_ROUTES))("POST %s", (path, route) => {
  const url = `${ADMIN_PREFIX}${path}`;

  test.each(Object.entries(route.ids ?? {}))(
    "answers 404 for an unknown %s, and 4xx for anything that is no id of it",
    async (name, field) => {
      const { gone, others, records, send } = await setupAdminApi();
      const post = (value: unknown) =>
        send(url, {
          body: JSON.stringify({ ...bodyWith(route, records), [name]: value }),
        });

      for (const unknown of [gone[field], others[field]]) {
        const answer = await post(unknown);
        expect(answer.status, answer.error).toBe(404);
        expect(answer.error).toMatch(/ not found$/);
      }
      for (const wrong of ["not-an-id", strangerTo(field, records)]) {
        const answer = await post(wrong);
        expect(answer).toEqual({ error: `Invalid ${name}`, status: 400 });
      }
    }
  );

  test("never answers 500 to a malformed body", async () => {
    const { records, send } = await setupAdminApi();
    for (const body of ["", "{", "[]", "null", '"text"']) {
      const answer = await send(url, { body });
      expect(answer).toEqual({ error: "Invalid JSON body", status: 400 });
    }
    const valid = bodyWith(route, records);
    for (const name of Object.keys(valid)) {
      for (const value of [{ nested: true }, ["list"], -1.5, false, null]) {
        const body = JSON.stringify({ ...valid, [name]: value });
        const answer = await send(url, { body });
        expect(answer.status, `${body} ${answer.error}`).toBeLessThan(500);
      }
    }
    expect((await send(url, { body: "{}" })).status).toBeLessThan(500);
  });
});

describe.each(Object.entries(GET_ROUTES))("GET %s", (path, route) => {
  const url = `${ADMIN_PREFIX}${path}`;

  test.each(Object.entries(route.ids ?? {}))(
    "answers 404 for an unknown %s, and 4xx for anything that is no id of it",
    async (name, field) => {
      const { gone, others, records, send } = await setupAdminApi();
      const get = (id: string) => send(`${url}?${name}=${id}`);

      expect((await get(records[field])).status).toBe(200);
      for (const unknown of [gone[field], others[field]]) {
        const answer = await get(unknown);
        expect(answer.status, answer.error).toBe(404);
        expect(answer.error).toMatch(/ not found$/);
      }
      for (const wrong of ["", "not-an-id", strangerTo(field, records)]) {
        const answer = await get(wrong);
        expect(isClientError(answer.status), answer.error).toBe(true);
      }
    }
  );

  test("never answers 500 to a parameter it can’t read", async () => {
    const { records, send } = await setupAdminApi();
    const ids = Object.entries(route.ids ?? {}).map(
      ([name, field]) => `&${name}=${records[field]}`
    );
    for (const query of [
      "limit=abc",
      "limit=-1.5",
      "offset=abc",
      "offset=-1.5",
      "status=bogus",
      "statuses=bogus",
      "tagIds=bogus",
      "cursor=bogus",
    ]) {
      const answer = await send(`${url}?${query}${ids.join("")}`);
      expect(answer.status, `${query} ${answer.error}`).toBeLessThan(500);
    }
  });
});
