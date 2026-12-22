/// <reference types="vite/client" />
import { expect, test, vi } from "vitest";
import { api, internal } from "../../../_generated/api";
import { seedFeedback } from "../../../test.fixtures";
import { setupWorkspace } from "../../__tests__/workspace.fixtures";

const FULL_FOR_TEAM = /^This workspace holds the 100 requests of the Free plan/;
const FULL_FOR_OUTSIDERS =
  "This team isn’t taking new requests right now. Try again another day.";

vi.spyOn(console, "warn").mockImplementation(() => undefined);

const setupFullWorkspace = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  await t.run(async (ctx) => {
    for (let index = 0; index < 100; index++) {
      await seedFeedback(ctx, organizationId);
    }
  });
  const sendByKey = (hasPrivateAccess: boolean) =>
    t.mutation(
      internal.feedback.api_public_write.createFeedbackByOrganization,
      {
        description: "It fails on Safari.",
        hasPrivateAccess,
        organizationId,
        title: "Export fails",
      }
    );
  return { ...workspace, sendByKey };
};

test("a full plan stops the widget and the API like the board", async () => {
  const { customer, organizationId, sendByKey, t } = await setupFullWorkspace();
  const request = { organizationId, title: "Dark mode" };

  await expect(sendByKey(false)).rejects.toThrow(FULL_FOR_OUTSIDERS);
  await expect(
    t.mutation(api.feedback.actions.createPublicOrg, request)
  ).rejects.toThrow(FULL_FOR_OUTSIDERS);
  await expect(
    customer.mutation(api.feedback.mutations.create, {
      ...request,
      description: "",
    })
  ).rejects.toThrow(FULL_FOR_OUTSIDERS);
});

test("the team reads which plan is full", async () => {
  const { member, organizationId, sendByKey } = await setupFullWorkspace();

  await expect(sendByKey(true)).rejects.toThrow(FULL_FOR_TEAM);
  await expect(
    member.mutation(api.feedback.mutations.create, {
      description: "",
      organizationId,
      title: "Dark mode",
    })
  ).rejects.toThrow(FULL_FOR_TEAM);
});
