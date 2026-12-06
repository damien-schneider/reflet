/// <reference types="vite/client" />

import { describe, expect, test } from "vitest";
import { rateLimiter } from "../../shared/rate_limits";
import { setupTest } from "../../test.helpers";
import { consumeAuthEmailLimit } from "../email_rate_limit";

const SIGN_IN_ATTEMPTS_PER_WINDOW = 10;
const RESET_REQUESTS_PER_HOUR = 3;
const VERIFICATION_EMAILS_PER_WINDOW = 3;
const OUTBOUND_AUTH_EMAILS_PER_HOUR = 2000;

describe("auth email rate limit", () => {
  test("sign-in attempts are limited per normalized email, not globally", async () => {
    const t = setupTest();
    const results = await t.run(async (ctx) => {
      for (let i = 0; i < SIGN_IN_ATTEMPTS_PER_WINDOW; i++) {
        await consumeAuthEmailLimit(ctx, {
          body: { email: "ada@acme.test", password: "x" },
          path: "/sign-in/email",
        });
      }
      const sameEmail = await consumeAuthEmailLimit(ctx, {
        body: { email: " ADA@Acme.test ", password: "x" },
        path: "/sign-in/email",
      });
      const otherEmail = await consumeAuthEmailLimit(ctx, {
        body: { email: "grace@acme.test", password: "x" },
        path: "/sign-in/email",
      });
      return { otherEmail, sameEmail };
    });

    expect(results.sameEmail.ok).toBe(false);
    expect(results.otherEmail.ok).toBe(true);
  });

  test("password reset requests share one bucket across both reset paths", async () => {
    const t = setupTest();
    const results = await t.run(async (ctx) => {
      for (let i = 0; i < RESET_REQUESTS_PER_HOUR; i++) {
        await consumeAuthEmailLimit(ctx, {
          body: { email: "ada@acme.test" },
          path: "/request-password-reset",
        });
      }
      const reset = await consumeAuthEmailLimit(ctx, {
        body: { email: "ada@acme.test" },
        path: "/forget-password",
      });
      const signIn = await consumeAuthEmailLimit(ctx, {
        body: { email: "ada@acme.test", password: "x" },
        path: "/sign-in/email",
      });
      return { reset, signIn };
    });

    expect(results.reset.ok).toBe(false);
    expect(results.signIn.ok).toBe(true);
  });

  test("change-email requests are limited per new address", async () => {
    const t = setupTest();
    const results = await t.run(async (ctx) => {
      for (let i = 0; i < VERIFICATION_EMAILS_PER_WINDOW; i++) {
        await consumeAuthEmailLimit(ctx, {
          body: { callbackURL: "/", newEmail: "inbox@victim.test" },
          path: "/change-email",
        });
      }
      const sameTarget = await consumeAuthEmailLimit(ctx, {
        body: { newEmail: " INBOX@victim.test " },
        path: "/change-email",
      });
      const otherTarget = await consumeAuthEmailLimit(ctx, {
        body: { newEmail: "other@acme.test" },
        path: "/change-email",
      });
      return { otherTarget, sameTarget };
    });

    expect(results.sameTarget.ok).toBe(false);
    expect(results.otherTarget.ok).toBe(true);
  });

  test("outbound auth emails share one global hourly budget, sign-ins do not", async () => {
    const t = setupTest();
    const results = await t.run(async (ctx) => {
      await rateLimiter.limit(ctx, "authEmailSendGlobal", {
        count: OUTBOUND_AUTH_EMAILS_PER_HOUR - 1,
      });
      const lastBudgetedReset = await consumeAuthEmailLimit(ctx, {
        body: { email: "last@acme.test" },
        path: "/forget-password",
      });
      const freshEmailReset = await consumeAuthEmailLimit(ctx, {
        body: { email: "fresh@acme.test" },
        path: "/forget-password",
      });
      const signUp = await consumeAuthEmailLimit(ctx, {
        body: { email: "fresh@acme.test", password: "x" },
        path: "/sign-up/email",
      });
      const signIn = await consumeAuthEmailLimit(ctx, {
        body: { email: "fresh@acme.test", password: "x" },
        path: "/sign-in/email",
      });
      return { freshEmailReset, lastBudgetedReset, signIn, signUp };
    });

    expect(results.lastBudgetedReset.ok).toBe(true);
    expect(results.freshEmailReset.ok).toBe(false);
    expect(results.signUp.ok).toBe(false);
    expect(results.signIn.ok).toBe(true);
  });
});
