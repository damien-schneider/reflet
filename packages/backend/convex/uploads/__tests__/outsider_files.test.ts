/// <reference types="vite/client" />
import { expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import {
  CUSTOMER,
  requestDoc,
  setupWorkspace,
} from "../../feedback/__tests__/workspace.fixtures";
import { seedFeedback } from "../../test.fixtures";

const ELSEWHERE = "https://tracker.example.com/pixel.gif";
const REFUSED =
  "Upload the file here. A link to a file somewhere else can’t be attached.";

vi.spyOn(console, "warn").mockImplementation(() => undefined);

const setupFiles = async () => {
  const workspace = await setupWorkspace();
  const { t, organizationId } = workspace;
  const upload = async (sender: typeof workspace.customer) => {
    const storageId = await t.run((ctx) => ctx.storage.store(new Blob(["a"])));
    const url = await sender.mutation(api.storage.getStorageUrl, { storageId });
    if (!url) {
      throw new Error("The file has no address");
    }
    return url;
  };
  const seedOwnRequest = (attachments?: string[]) =>
    t.run((ctx) =>
      seedFeedback(ctx, organizationId, {
        attachments,
        authorId: CUSTOMER._id,
        isApproved: true,
      })
    );
  return { ...workspace, seedOwnRequest, upload };
};

test("a visitor’s request carries only files uploaded here", async () => {
  const { customer, organizationId, t, upload } = await setupFiles();
  const post = (attachments: string[]) =>
    t.mutation(api.feedback.actions.createPublicOrg, {
      attachments,
      organizationId,
      title: "Dark mode",
    });

  await expect(post([ELSEWHERE])).rejects.toThrow(REFUSED);

  const file = await upload(customer);
  const request = await requestDoc(t, await post([file]));
  expect(request.attachments).toEqual([file]);
});

test("a customer’s request carries only files uploaded here", async () => {
  const { customer, member, organizationId, upload } = await setupFiles();
  const post = (sender: typeof customer, attachments: string[]) =>
    sender.mutation(api.feedback.mutations.create, {
      attachments,
      description: "Our users ask for it.",
      organizationId,
      title: "Dark mode",
    });
  const file = await upload(customer);

  await expect(post(customer, [file, ELSEWHERE])).rejects.toThrow(REFUSED);
  await expect(post(customer, [file])).resolves.toBeDefined();
  await expect(post(member, [ELSEWHERE])).resolves.toBeDefined();
});

test("editing a request can’t bring in a file from elsewhere", async () => {
  const { customer, seedOwnRequest, t } = await setupFiles();
  const old = "https://old.example.com/kept.png";
  const id = await seedOwnRequest([old]);
  const edit = (attachments: string[]) =>
    customer.mutation(api.feedback.mutations.update, { attachments, id });

  await expect(edit([old, ELSEWHERE])).rejects.toThrow(REFUSED);

  await edit([old]);
  expect((await requestDoc(t, id)).attachments).toEqual([old]);
});

test("a customer’s comment carries only files uploaded here", async () => {
  const { customer, member, seedOwnRequest, upload } = await setupFiles();
  const feedbackId = await seedOwnRequest();
  const comment = (sender: typeof customer, attachments: string[]) =>
    sender.mutation(api.feedback.comments.create, {
      attachments,
      body: "Like this",
      feedbackId,
    });
  const file = await upload(customer);

  await expect(comment(customer, [ELSEWHERE])).rejects.toThrow(REFUSED);
  const id = await comment(customer, [file]);
  await expect(
    customer.mutation(api.feedback.comments.update, {
      attachments: [file, ELSEWHERE],
      body: "Like this",
      id,
    })
  ).rejects.toThrow(REFUSED);
  await expect(comment(member, [ELSEWHERE])).resolves.toBeDefined();
});
