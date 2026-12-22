/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import { seedFeedback } from "../../test.fixtures";
import {
  CUSTOMER,
  MEMBER,
  seedExternalUser,
  setupWorkspace,
} from "./workspace.fixtures";

const WIDGET_ADDRESS = "ann@customer.test";

/** Email-link accounts and some apps carry the address as the name. */
const setup = async () => {
  const workspace = await setupWorkspace({}, [
    MEMBER,
    { ...CUSTOMER, name: CUSTOMER.email },
  ]);
  const { customer, organizationId, t } = workspace;
  const externalUserId = await seedExternalUser(t, organizationId, {
    email: WIDGET_ADDRESS,
    name: WIDGET_ADDRESS,
  });
  const [portalRequest, widgetRequest] = await t.run(async (ctx) => [
    await seedFeedback(ctx, organizationId, { authorId: CUSTOMER._id }),
    await seedFeedback(ctx, organizationId, { externalUserId }),
  ]);
  await customer.mutation(api.feedback.comments.create, {
    body: "Please",
    feedbackId: portalRequest,
  });
  await t.mutation(
    internal.feedback.api_public_write.addCommentByOrganization,
    {
      body: "Me too",
      externalUserId,
      feedbackId: portalRequest,
      hasPrivateAccess: false,
      organizationId,
    }
  );
  return { ...workspace, portalRequest, widgetRequest };
};

test("nobody outside the team reads an address somebody uses as a name", async () => {
  const { organizationId, portalRequest, t, widgetRequest } = await setup();

  const seen = JSON.stringify([
    await t.query(api.feedback.list.listByOrganization, { organizationId }),
    await t.query(api.feedback.queries.get, { id: portalRequest }),
    await t.query(api.feedback.queries.get, { id: widgetRequest }),
    await t.query(api.feedback.comments.list, { feedbackId: portalRequest }),
    await t.query(
      internal.feedback.api_public_list.listFeedbackByOrganization,
      {
        organizationId,
      }
    ),
    await t.query(internal.feedback.api_public.listCommentsByOrganization, {
      feedbackId: portalRequest,
      organizationId,
    }),
  ]);

  expect(seen).toContain("Me too");
  expect(seen).not.toContain(CUSTOMER.email);
  expect(seen).not.toContain(WIDGET_ADDRESS);
});

test("members still read it", async () => {
  const { member, widgetRequest } = await setup();

  expect(
    (await member.query(api.feedback.queries.get, { id: widgetRequest }))
      ?.author
  ).toMatchObject({ email: WIDGET_ADDRESS, name: WIDGET_ADDRESS });
});
