/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api, internal } from "../../_generated/api";
import {
  ADMIN,
  MEMBER,
  OUTSIDER,
  setupRelease,
} from "../announcements/__tests__/release.fixtures";

const setup = async (status: "completed" | "generating") => {
  const org = await setupRelease();
  const jobId = await org.t.run((ctx) =>
    ctx.db.insert("retroactiveJobs", {
      createdAt: 1,
      groupingStrategy: "auto",
      organizationId: org.organizationId,
      skipExistingVersions: true,
      status,
      targetBranch: "main",
      updatedAt: 1,
    })
  );
  const shown = (user = MEMBER) =>
    org.as(user).query(api.changelog.retroactive.getRetroactiveJob, {
      organizationId: org.organizationId,
    });
  const dismiss = (user = ADMIN) =>
    org
      .as(user)
      .mutation(api.changelog.retroactive.dismissRetroactiveJob, { jobId });
  const cancel = () =>
    org
      .as(ADMIN)
      .mutation(api.changelog.retroactive.cancelRetroactiveChangelog, {
        jobId,
      });
  return { ...org, cancel, dismiss, jobId, shown };
};

test("a finished backfill is shown to the team until an admin dismisses it", async () => {
  const { dismiss, jobId, shown } = await setup("completed");
  expect((await shown())?._id).toBe(jobId);
  expect(await shown(OUTSIDER)).toBeNull();
  await expect(dismiss(MEMBER)).rejects.toThrow("admin");

  await dismiss();

  expect(await shown()).toBeNull();
});

test("a backfill that still runs cannot be dismissed", async () => {
  const { dismiss, shown } = await setup("generating");

  await expect(dismiss()).rejects.toThrow("Cancel the job");
  expect(await shown()).not.toBeNull();
});

test("a cancelled backfill stays cancelled when a running phase reports late", async () => {
  const { cancel, jobId, shown, t } = await setup("generating");
  await t.run((ctx) =>
    ctx.db.insert("retroactiveCommits", {
      commits: [],
      createdAt: 1,
      groupId: "v1",
      jobId,
    })
  );
  await cancel();

  const { updateJobProgress } = internal.changelog.retroactive_mutations;
  await t.mutation(updateJobProgress, {
    currentStep: "Generating notes for v1 (1/3)",
    jobId,
    status: "generating",
  });
  expect(await shown()).toMatchObject({ status: "cancelled" });
  expect(await shown()).not.toHaveProperty("currentStep");

  await t.mutation(updateJobProgress, { jobId, status: "completed" });
  expect((await shown())?.status).toBe("cancelled");
  expect(
    await t.run((ctx) => ctx.db.query("retroactiveCommits").collect())
  ).toEqual([]);
});

test("cancelling a backfill that just finished keeps its result", async () => {
  const { cancel, shown } = await setup("completed");

  await cancel();

  expect((await shown())?.status).toBe("completed");
});
