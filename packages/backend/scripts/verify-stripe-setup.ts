#!/usr/bin/env npx tsx

/**
 * Stripe Setup Verification Script
 *
 * This script verifies that Stripe is properly configured for the Reflet application.
 * Run this before `bun run convex deploy` to ensure billing will work correctly.
 *
 * Usage:
 *   bun run verify:stripe           # Test mode (uses .env.local with sk_test_...)
 *   bun run verify:stripe:prod      # Production mode (uses .env.production with sk_live_...)
 *
 * Required environment variables (same names in both files):
 *   - STRIPE_SECRET_KEY
 *   - STRIPE_WEBHOOK_SECRET
 *   - STRIPE_PRICE_PRO_MONTHLY
 *   - STRIPE_PRICE_PRO_YEARLY
 */

import { config } from "dotenv";
import Stripe from "stripe";
import { PLAN_CURRENCY, PLAN_PRICES } from "../convex/billing/plan_limits";

// Load appropriate env file based on mode
const isProductionMode = process.env.STRIPE_MODE === "production";
config({ path: isProductionMode ? ".env.production" : ".env.local" });

const CENTS_PER_EURO = 100;

interface ExpectedPrice {
  amount: number;
  currency: string;
  envName: string;
  interval: "month" | "year";
  name: string;
}

/** The prices the site shows. Stripe has to charge exactly these. */
const EXPECTED_PRICES = {
  proMonthly: {
    amount: PLAN_PRICES.pro.monthly * CENTS_PER_EURO,
    currency: PLAN_CURRENCY.toLowerCase(),
    envName: "STRIPE_PRICE_PRO_MONTHLY",
    interval: "month",
    name: "Pro Monthly",
  },
  proYearly: {
    amount: PLAN_PRICES.pro.yearly * CENTS_PER_EURO,
    currency: PLAN_CURRENCY.toLowerCase(),
    envName: "STRIPE_PRICE_PRO_YEARLY",
    interval: "year",
    name: "Pro Yearly",
  },
} satisfies Record<string, ExpectedPrice>;

interface VerificationResult {
  details?: string;
  message: string;
  success: boolean;
}

async function verifyStripeKey(stripe: Stripe): Promise<VerificationResult> {
  try {
    // Try to list customers (limited to 1) to verify the key works
    await stripe.customers.list({ limit: 1 });
    return { message: "Stripe API key is valid", success: true };
  } catch (error) {
    return {
      details: error instanceof Error ? error.message : String(error),
      message: "Stripe API key is invalid or missing",
      success: false,
    };
  }
}

function priceProblems(price: Stripe.Price, expected: ExpectedPrice): string[] {
  const interval = price.recurring?.interval;
  return [
    price.active ? null : "Price is not active",
    price.unit_amount === expected.amount
      ? null
      : `The site shows ${expected.amount}, Stripe charges ${price.unit_amount} (in cents)`,
    price.currency === expected.currency
      ? null
      : `Expected currency ${expected.currency}, got ${price.currency}`,
    interval === expected.interval
      ? null
      : `Expected interval ${expected.interval}, got ${interval}`,
  ].filter((problem) => problem !== null);
}

function productName(product: Stripe.Price["product"]): string {
  return typeof product === "object" && "name" in product
    ? product.name
    : "Unknown product";
}

async function verifyPrice(
  stripe: Stripe,
  priceId: string,
  expected: ExpectedPrice
): Promise<VerificationResult> {
  const { envName, name } = expected;
  if (!priceId) {
    return {
      details: `Set the ${envName} environment variable`,
      message: `${name} price ID is not set`,
      success: false,
    };
  }

  try {
    const price = await stripe.prices.retrieve(priceId, {
      expand: ["product"],
    });
    const problems = priceProblems(price, expected);
    if (problems.length > 0) {
      return {
        details: problems.join("; "),
        message: `${name} price does not match the site`,
        success: false,
      };
    }
    const amount = expected.amount / CENTS_PER_EURO;
    return {
      message: `${name} price verified: ${productName(price.product)} - ${amount} ${PLAN_CURRENCY}/${expected.interval}`,
      success: true,
    };
  } catch (error) {
    return {
      details: error instanceof Error ? error.message : String(error),
      message: `${name} price not found: ${priceId}`,
      success: false,
    };
  }
}

async function verifyWebhook(
  stripe: Stripe,
  expectedPath: string
): Promise<VerificationResult> {
  try {
    const webhooks = await stripe.webhookEndpoints.list({ limit: 100 });

    const matchingWebhook = webhooks.data.find((wh) =>
      wh.url.includes(expectedPath)
    );

    if (!matchingWebhook) {
      return {
        details:
          "Create a webhook at https://dashboard.stripe.com/webhooks with endpoint URL: https://your-deployment.convex.site/stripe/webhook",
        message: "No webhook endpoint found for /stripe/webhook",
        success: false,
      };
    }

    if (matchingWebhook.status !== "enabled") {
      return {
        details: `Status: ${matchingWebhook.status}`,
        message: "Webhook endpoint is not enabled",
        success: false,
      };
    }

    const requiredEvents = [
      "checkout.session.completed",
      "customer.subscription.created",
      "customer.subscription.updated",
      "customer.subscription.deleted",
    ];

    const missingEvents = requiredEvents.filter(
      (event) => !matchingWebhook.enabled_events.includes(event)
    );

    if (missingEvents.length > 0) {
      return {
        details: `Missing: ${missingEvents.join(", ")}`,
        message: "Webhook is missing required events",
        success: false,
      };
    }

    return {
      details: `Events: ${matchingWebhook.enabled_events.length} configured`,
      message: `Webhook configured: ${matchingWebhook.url}`,
      success: true,
    };
  } catch (error) {
    return {
      details: error instanceof Error ? error.message : String(error),
      message: "Failed to verify webhook configuration",
      success: false,
    };
  }
}

interface EnvConfig {
  isProduction: boolean;
  modeLabel: string;
  priceMonthly: string | undefined;
  priceYearly: string | undefined;
  stripeSecretKey: string | undefined;
  webhookSecret: string | undefined;
}

function getEnvConfig(): EnvConfig {
  const isProduction = process.env.STRIPE_MODE === "production";

  return {
    isProduction,
    modeLabel: isProduction ? "PRODUCTION" : "TEST",
    priceMonthly: process.env.STRIPE_PRICE_PRO_MONTHLY,
    priceYearly: process.env.STRIPE_PRICE_PRO_YEARLY,
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  };
}

function logResult(result: VerificationResult): void {
  const icon = result.success ? "✅" : "❌";
  console.log(`   ${icon} ${result.message}`);
  if (result.details) {
    console.log(`      ${result.details}`);
  }
}

function printMissingKeyError(isProduction: boolean): void {
  console.log("\n❌ STRIPE_SECRET_KEY is not set");
  const envFile = isProduction ? ".env.production" : ".env.local";
  const keyType = isProduction ? "sk_live_..." : "sk_test_...";
  console.log(`   Add STRIPE_SECRET_KEY=${keyType} to ${envFile}\n`);
}

function warnKeyModeMismatch(
  stripeSecretKey: string,
  isProduction: boolean
): void {
  const isLiveKey = stripeSecretKey.startsWith("sk_live_");
  const isTestKey = stripeSecretKey.startsWith("sk_test_");

  if (isProduction && isTestKey) {
    console.log(
      "\n⚠️  WARNING: Running in PRODUCTION mode but using a TEST key (sk_test_...)"
    );
    console.log(
      "   Update STRIPE_SECRET_KEY in .env.production with sk_live_...\n"
    );
  } else if (!isProduction && isLiveKey) {
    console.log(
      "\n⚠️  WARNING: Running in TEST mode but using a LIVE key (sk_live_...)"
    );
    console.log(
      "   Use bun run verify:stripe:prod for production verification\n"
    );
  }
}

function printSummary(
  results: VerificationResult[],
  hasWebhookSecret: boolean
): void {
  console.log(`\n${"=".repeat(50)}`);
  const failedCount = results.filter((r) => !r.success).length;
  const warningCount = hasWebhookSecret ? 0 : 1;

  if (failedCount === 0 && warningCount === 0) {
    console.log("\n✅ All Stripe checks passed! Ready to deploy.\n");
    process.exit(0);
  }

  if (failedCount === 0) {
    console.log(
      `\n⚠️  ${warningCount} warning(s). Review above and fix if needed.\n`
    );
    process.exit(0);
  }

  console.log(
    `\n❌ ${failedCount} check(s) failed. Fix the issues above before deploying.\n`
  );
  process.exit(1);
}

function logWebhookSecret(webhookSecret: string | undefined): void {
  console.log("\n5. Checking Webhook Secret...");
  if (webhookSecret) {
    console.log("   ✅ STRIPE_WEBHOOK_SECRET is set");
    return;
  }
  console.log("   ⚠️  STRIPE_WEBHOOK_SECRET is not set");
  console.log(
    "      Webhooks will fail without this. Get it from Stripe Dashboard > Webhooks > Your endpoint > Signing secret"
  );
}

async function verifySetup(
  stripe: Stripe,
  { priceMonthly, priceYearly }: EnvConfig
): Promise<VerificationResult[]> {
  const checks = [
    {
      run: () =>
        verifyPrice(stripe, priceMonthly ?? "", EXPECTED_PRICES.proMonthly),
      title: "2. Verifying Pro Monthly Price...",
    },
    {
      run: () =>
        verifyPrice(stripe, priceYearly ?? "", EXPECTED_PRICES.proYearly),
      title: "3. Verifying Pro Yearly Price...",
    },
    {
      run: () => verifyWebhook(stripe, "/stripe/webhook"),
      title: "4. Verifying Webhook Configuration...",
    },
  ];
  const results: VerificationResult[] = [];
  for (const { run, title } of checks) {
    console.log(`\n${title}`);
    const result = await run();
    results.push(result);
    logResult(result);
  }
  return results;
}

async function main() {
  const env = getEnvConfig();

  console.log(
    `\n🔍 Verifying Stripe Setup for Reflet (${env.modeLabel} MODE)\n`
  );
  console.log("=".repeat(50));

  if (env.isProduction) {
    console.log("⚠️  Running in PRODUCTION mode - using live Stripe keys\n");
  }

  if (!env.stripeSecretKey) {
    printMissingKeyError(env.isProduction);
    process.exit(1);
  }

  warnKeyModeMismatch(env.stripeSecretKey, env.isProduction);

  const stripe = new Stripe(env.stripeSecretKey);

  console.log("\n1. Verifying Stripe API Key...");
  const keyResult = await verifyStripeKey(stripe);
  logResult(keyResult);
  if (!keyResult.success) {
    console.log("\n❌ Cannot continue without valid API key\n");
    process.exit(1);
  }

  const results = await verifySetup(stripe, env);
  logWebhookSecret(env.webhookSecret);
  printSummary(results, Boolean(env.webhookSecret));
}

main().catch((error) => {
  console.error("\n❌ Script failed:", error);
  process.exit(1);
});
