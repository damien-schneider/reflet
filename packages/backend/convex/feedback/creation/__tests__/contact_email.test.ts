/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { CONTACT_EMAIL_PATTERN } from "../../../../../sdk/src/feedback/core/submission/contact-email";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import { setupWorkspace } from "../../__tests__/workspace.fixtures";

const PUBLIC_KEY = "fb_pub_contact";
const ADDRESS = "ada@example.com";
const WORDS = "The CSV has no rows";
const TITLE = "Export is empty";

interface Report {
  contactEmail?: string;
  description: string;
}

const setup = async () => {
  const workspace = await setupWorkspace();
  const { member, organizationId, t } = workspace;
  await t.run((ctx) =>
    ctx.db.insert("organizationApiKeys", {
      createdAt: Date.now(),
      isActive: true,
      name: "Widget",
      organizationId,
      publicKey: PUBLIC_KEY,
      secretKeyHash: "c".repeat(64),
    })
  );
  const headers = { Authorization: `Bearer ${PUBLIC_KEY}` };
  const send = (report: Report) =>
    t.fetch("/api/v1/feedback/create", {
      body: JSON.stringify({ title: TITLE, ...report }),
      headers,
      method: "POST",
    });
  const stored = async () => {
    const request = await t.run((ctx) => ctx.db.query("feedback").unique());
    if (!request) {
      throw new Error("Nothing was stored");
    }
    return request;
  };
  const read = async (path: string) =>
    await (await t.fetch(`/api/v1/feedback/${path}`, { headers })).json();
  const portalIdeas = (search?: string) =>
    t.query(api.feedback.portal.listIdeas, { organizationId, search });
  return {
    ...workspace,
    detailFor: (id: Id<"feedback">) =>
      member.query(api.feedback.queries.get, { id }),
    portalIdeas,
    publish: (id: Id<"feedback">) =>
      t.run((ctx) => ctx.db.patch(id, { isApproved: true })),
    read,
    /** What somebody outside the team can load about a request. */
    readOutside: async (id: Id<"feedback">) =>
      JSON.stringify([
        await read("list"),
        await read(`item?id=${id}`),
        await read("similar?title=export"),
        await portalIdeas(),
        await t.query(api.feedback.queries.get, { id }),
      ]),
    send,
    stored,
  };
};

const FORMS: [string, string, Report][] = [
  [
    "its own field",
    ADDRESS,
    { contactEmail: ` ${ADDRESS} `, description: WORDS },
  ],
  [
    "the end of the description, as older SDKs send it",
    ADDRESS,
    { description: `${WORDS}\n\n---\nContact: ${ADDRESS}` },
  ],
  [
    "that end without a dot, which older SDKs let through",
    "ada@example",
    { description: `${WORDS}\n\n---\nContact: ada@example` },
  ],
];

describe.each(FORMS)("an address left in %s", (_, address, report) => {
  test("is kept apart from the words, for the team alone", async () => {
    const workspace = await setup();
    const { organizationId } = workspace;
    expect((await workspace.send(report)).status).toBe(201);
    const request = await workspace.stored();
    expect(request).toMatchObject({
      contactEmail: address,
      description: WORDS,
    });
    await workspace.publish(request._id);

    const outside = await workspace.readOutside(request._id);
    expect(outside).toContain(WORDS);
    expect(outside).not.toContain(address);
    expect(await workspace.detailFor(request._id)).toMatchObject({
      contactEmail: address,
      description: WORDS,
    });
    const rows = await workspace.member.query(
      api.feedback.list.listByOrganization,
      { organizationId }
    );
    expect(JSON.stringify(rows)).toContain(TITLE);
    expect(JSON.stringify(rows)).not.toContain(address);
  });

  test("does not lead to the request in a search", async () => {
    const { portalIdeas, publish, read, send, stored } = await setup();
    await send(report);
    await publish((await stored())._id);

    expect(await portalIdeas("rows")).toMatchObject({ total: 1 });
    expect(await portalIdeas(address)).toMatchObject({ total: 0 });
    expect(await read(`list?search=${address}`)).toMatchObject({ total: 0 });
  });

  test("stays with its request when that is merged into another", async () => {
    const workspace = await setup();
    const { organizationId, t } = workspace;
    await workspace.send(report);
    const { _id } = await workspace.stored();
    await workspace.publish(_id);
    const targetId = await t.run((ctx) =>
      seedFeedback(ctx, organizationId, { title: "Exports lose rows" })
    );
    await workspace.admin.mutation(api.duplicates.merge.mergeFeedback, {
      sourceFeedbackId: _id,
      targetFeedbackId: targetId,
    });

    for (const id of [_id, targetId]) {
      const outside = await workspace.readOutside(id);
      expect(outside).toContain("Exports lose rows");
      expect(outside).not.toContain(address);
    }
    expect(await workspace.detailFor(_id)).toMatchObject({
      contactEmail: address,
    });
  });
});

describe("what is not an address", () => {
  test("refuses a field that cannot be written to", async () => {
    const { send, t } = await setup();
    const response = await send({ contactEmail: "ada@", description: WORDS });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: "Enter a valid email address",
    });
    expect(await t.run((ctx) => ctx.db.query("feedback").first())).toBeNull();
  });

  test.each([
    `${WORDS}\n\n---\nContact: me on Slack`,
    `${WORDS}\n\n---\nContact: @ada`,
    `${WORDS}\n\n---\nContact: ${ADDRESS}\n\nThanks`,
    `Contact: ${ADDRESS}`,
  ])("leaves %j as it was written", async (description) => {
    const { send, stored } = await setup();
    await send({ contactEmail: "", description });
    const request = await stored();
    expect(request.description).toBe(description);
    expect(request.contactEmail).toBeUndefined();
  });
});

test.each([ADDRESS, "ada@example", "ada@example."])(
  "the form of the SDK and the server agree on %s",
  async (contactEmail) => {
    const { send } = await setup();
    const { status } = await send({ contactEmail, description: WORDS });
    const accepted = new RegExp(`^(?:${CONTACT_EMAIL_PATTERN})$`, "v");
    expect(accepted.test(contactEmail)).toBe(status === 201);
  }
);
