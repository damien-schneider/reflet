/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { reachByEmail } from "../../notifications/team_alerts";
import {
  CUSTOMER,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
import { setupTest } from "../../test.helpers";
import { CUSTOMER_REF, setupPeople } from "./profile.fixtures";

stubSupportResendKeyForFile();

const shippedReach = async (
  options: { pro: boolean },
  change?: { emailOnFeedbackShipped: boolean }
) => {
  const people = await setupPeople(options);
  await people.seedRequest({ authorId: CUSTOMER._id });
  if (change) {
    await people.t.run((ctx) =>
      ctx.db.insert("userNotificationPreferences", {
        createdAt: Date.now(),
        notifyOnInvitation: true,
        notifyOnNewComment: true,
        notifyOnNewSupportMessage: true,
        notifyOnStatusChange: true,
        notifyOnVoteMilestone: true,
        pushEnabled: true,
        pushPromptDismissed: false,
        updatedAt: Date.now(),
        userId: CUSTOMER._id,
        ...change,
      })
    );
  }
  return (await people.profileFor(CUSTOMER_REF))?.reach;
};

test("release emails follow the plan and the person’s own choice", async () => {
  expect(await shippedReach({ pro: false })).toEqual({
    releases: { byEmail: false, reason: "not_on_plan" },
    replies: null,
  });
  expect(await shippedReach({ pro: true })).toMatchObject({
    releases: { byEmail: true, reason: "emailed" },
  });
  expect(
    await shippedReach({ pro: true }, { emailOnFeedbackShipped: false })
  ).toMatchObject({ releases: { byEmail: false, reason: "turned_off" } });
});

test("people outside the team hear nothing about a private workspace", async () => {
  const people = await setupPeople({ pro: true });
  await people.seedRequest({ authorId: CUSTOMER._id });
  await people.t.run((ctx) =>
    ctx.db.patch(people.organizationId, { isPublic: false })
  );
  expect((await people.profileFor(CUSTOMER_REF))?.reach.releases).toEqual({
    byEmail: false,
    reason: "cannot_open",
  });
});

test("an address nobody confirmed is not a choice against emails", async () => {
  const t = setupTest({ authUsers: [{ ...CUSTOMER, emailVerified: false }] });
  expect(
    await t.run((ctx) =>
      reachByEmail(ctx, {
        preference: "emailOnFeedbackShipped",
        userId: CUSTOMER._id,
      })
    )
  ).toEqual({ unreachable: "no_verified_email" });
});

test("replies say whether they also go out by email, and why not", async () => {
  const people = await setupPeople({ pro: true });
  const guest = await people.openGuestConversation();
  expect((await people.profileFor({ conversationId: guest }))?.reach).toEqual({
    releases: { byEmail: false, reason: "no_verified_email" },
    replies: { byEmail: false, reason: "unverified_contact" },
  });
  const customer = await people.openCustomerConversation();
  expect(
    (await people.profileFor({ conversationId: customer }))?.reach.replies
  ).toEqual({ byEmail: true, reason: "notice" });
});
