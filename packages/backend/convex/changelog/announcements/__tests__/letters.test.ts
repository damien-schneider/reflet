/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  lettersTo,
  MEMBER,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "./release.fixtures";

const SITE_URL = "https://reflet.test";
const CONVEX_SITE_URL = "https://convex.reflet.test";
const READER = "reader@acme.test";
const TOKEN_PATTERN = /token=([\w-]+)/;

beforeEach(() => {
  startFakeEmailProvider();
  vi.stubEnv("SITE_URL", SITE_URL);
  vi.stubEnv("CONVEX_SITE_URL", CONVEX_SITE_URL);
});
afterEach(stopFakeEmailProvider);

type Setup = Parameters<typeof setupRelease>[0];

const publishTo = async (setup?: Setup) => {
  const org = await setupRelease(setup);
  await org.vote({ userId: VOTER._id });
  await org.subscriber({ email: READER });
  await org.publish();
  await org.letEmailsLeave();
  return org;
};

describe("a release email", () => {
  test("comes from the workspace and says what this person asked for", async () => {
    const { feedbackId, releaseId } = await publishTo({
      organization: { logo: "https://files.example.com/acme.png" },
    });

    const [letter] = lettersTo(VOTER.email);

    expect(letter?.from).toBe('"Acme" <notifications@mail.reflet.app>');
    expect(letter?.subject).toBe("What you asked for shipped: Night shift");
    expect(letter?.html).toContain("https://files.example.com/acme.png");
    expect(letter?.html).toContain("Dark mode");
    expect(letter?.html).toContain(`${SITE_URL}/acme/feedback/${feedbackId}`);
    expect(letter?.html).toContain(
      `${SITE_URL}/acme/changelog#release-${releaseId}`
    );
    expect(letter?.text).toContain("v1.2.0");
    expect(letter?.text).toContain("Reflet now follows your system theme.");
  });

  test("to a subscriber who asked for nothing is about the release alone", async () => {
    await publishTo();

    const [letter] = lettersTo(READER);

    expect(letter?.subject).toBe("Night shift");
    expect(letter?.text).not.toContain("Dark mode");
  });

  test("keeps the sender name of a workspace inside the From header", async () => {
    await publishTo({
      organization: { name: 'Acme" <x@evil.test>\r\nBcc: y@evil.test' },
    });

    expect(lettersTo(READER)[0]?.from).toBe(
      '"Acme x@evil.testBcc: y@evil.test" <notifications@mail.reflet.app>'
    );
  });

  test.each([
    ["waits for approval", { isApproved: false }],
    ["was turned down", { publicationRejectedAt: 1 }],
  ])(
    "names a request that %s to the team alone",
    async (_how, held: Partial<Doc<"feedback">>) => {
      const org = await setupRelease();
      await org.vote({ userId: VOTER._id });
      await org.vote({ userId: MEMBER._id });
      await org.t.run((ctx) => ctx.db.patch(org.feedbackId, held));

      await org.publish();
      await org.letEmailsLeave();

      const [toCustomer] = lettersTo(VOTER.email);
      const [toMember] = lettersTo(MEMBER.email);
      expect(toCustomer?.subject).toBe(
        "What you asked for shipped: Night shift"
      );
      expect(toCustomer?.html).not.toContain("Dark mode");
      expect(toCustomer?.html).not.toContain(org.feedbackId);
      expect(toMember?.text).toContain("Dark mode");
      expect(toMember?.html).not.toContain(org.feedbackId);
    }
  );

  test("keeps the words of a held request from the voters it got in a merge", async () => {
    const org = await setupRelease();
    await org.vote({ userId: VOTER._id });
    const heldId = await org.t.run((ctx) =>
      seedFeedback(ctx, org.organizationId, {
        isApproved: false,
        title: "Unreviewed words",
      })
    );
    await org.as(ADMIN).mutation(api.duplicates.merge.mergeFeedback, {
      sourceFeedbackId: org.feedbackId,
      targetFeedbackId: heldId,
    });

    await org.publish();
    await org.letEmailsLeave();

    const [letter] = lettersTo(VOTER.email);
    expect(letter?.subject).toBe("What you asked for shipped: Night shift");
    expect(letter?.html).not.toContain("Unreviewed words");
    expect(letter?.text).not.toContain("Unreviewed words");
  });

  test.each([
    ["the mail client’s own button", VOTER.email],
    ["the mail client’s own button, as a subscriber", READER],
  ])("can be stopped with %s, without an account", async (_how, address) => {
    const org = await publishTo();
    const headers = lettersTo(address)[0]?.headers;
    const url = headers?.["List-Unsubscribe"]?.slice(1, -1) ?? "";

    expect(headers?.["List-Unsubscribe-Post"]).toBe(
      "List-Unsubscribe=One-Click"
    );
    expect(url.startsWith(`${CONVEX_SITE_URL}/changelog-unsubscribe?`)).toBe(
      true
    );
    const response = await org.t.fetch(url.slice(CONVEX_SITE_URL.length), {
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(await nextReleaseReaches(org, address)).toBe(false);
  });

  test("can be stopped from its footer, and that can be undone", async () => {
    const org = await publishTo();
    const footerLink = lettersTo(VOTER.email)[0]?.text ?? "";
    const token = TOKEN_PATTERN.exec(footerLink)?.[1] ?? "";

    await expect(
      org.t.mutation(api.changelog.subscriptions.unsubscribeByToken, { token })
    ).resolves.toEqual({
      alreadyDone: false,
      changelogUrl: `${SITE_URL}/acme/changelog`,
      list: "requests",
      organizationName: "Acme",
      organizationSlug: "acme",
    });
    expect(await nextReleaseReaches(org, VOTER.email)).toBe(false);

    await org.t.mutation(api.changelog.subscriptions.resubscribeByToken, {
      token,
    });
    expect(await nextReleaseReaches(org, VOTER.email)).toBe(true);
  });

  test("keeps the same unsubscribe link from one release to the next", async () => {
    const org = await publishTo();
    await nextReleaseReaches(org, VOTER.email);

    const links = lettersTo(VOTER.email).map(
      ({ headers }) => headers?.["List-Unsubscribe"]
    );

    expect(links).toHaveLength(2);
    expect(new Set(links).size).toBe(1);
  });
});

/** Publishes the same release as if it were a new one. */
const nextReleaseReaches = async (
  org: Awaited<ReturnType<typeof setupRelease>>,
  address: string
): Promise<boolean> => {
  const before = lettersTo(address).length;
  await org.t.run((ctx) =>
    ctx.db.patch(org.releaseId, {
      notifiedAt: undefined,
      publishedAt: undefined,
    })
  );
  await org.publish();
  await org.letEmailsLeave();
  return lettersTo(address).length > before;
};
