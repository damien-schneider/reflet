/// <reference types="vite/client" />
import { expect, test } from "vitest";
import type { Doc, Id } from "../../_generated/dataModel";
import {
  CUSTOMER,
  OUTSIDER,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
import { setupPeople } from "./profile.fixtures";

stubSupportResendKeyForFile();

const setupThread = async () => {
  const people = await setupPeople();
  const seedReply = (
    feedbackId: Id<"feedback">,
    author: Pick<Doc<"comments">, "authorId" | "externalUserId">
  ) =>
    people.t.run((ctx) =>
      ctx.db.insert("comments", {
        body: "Me too",
        createdAt: 1000,
        feedbackId,
        isOfficial: false,
        updatedAt: 1000,
        ...author,
      })
    );
  return { ...people, seedReply };
};

test("a reply leads to the person who wrote it", async () => {
  const people = await setupThread();
  const feedbackId = await people.seedRequest();
  const externalUserId = await people.seedAppUser();
  const fromApp = await people.seedReply(feedbackId, { externalUserId });
  const fromPortal = await people.seedReply(feedbackId, {
    authorId: CUSTOMER._id,
  });

  expect(await people.profileFor({ commentId: fromApp })).toMatchObject({
    kind: "verified",
    name: "Sofia Klein",
  });
  expect(await people.profileFor({ commentId: fromPortal })).toMatchObject({
    email: CUSTOMER.email,
    kind: "portal",
  });
});

test("nobody learns who wrote elsewhere, or without a name", async () => {
  const people = await setupThread();
  const here = await people.seedRequest();
  const elsewhere = await people.seedForeignRequest();
  const nameless = await people.seedReply(here, {});
  const foreign = await people.seedReply(elsewhere, {
    authorId: CUSTOMER._id,
  });
  const known = await people.seedReply(here, { authorId: CUSTOMER._id });

  expect(await people.profileFor({ commentId: nameless })).toBeNull();
  expect(await people.profileFor({ commentId: foreign })).toBeNull();
  expect(await people.profileFor({ commentId: known }, OUTSIDER)).toBeNull();
});
