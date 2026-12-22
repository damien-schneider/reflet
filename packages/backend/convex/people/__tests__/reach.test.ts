/// <reference types="vite/client" />
import { expect, test } from "vitest";
import {
  CUSTOMER,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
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

test("release emails follow the plan and the person's own choice", async () => {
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
