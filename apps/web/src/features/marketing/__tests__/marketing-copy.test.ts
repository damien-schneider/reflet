import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  monthlyPriceBilledYearly,
  PLAN_PRICES,
} from "@reflet/backend/convex/billing/plan_limits";
import { describe, expect, it } from "vitest";
import { formatPrice } from "@/features/homepage/components/pricing/pricing-plans";
import {
  BUILD_ITEMS,
  NOTIFY_ITEMS,
} from "@/features/marketing/integrations/integrations-data";
import { FEATURE_STEPS } from "@/features/marketing/product/feature-steps";

const MONTHS_PER_YEAR = 12;
const WEB_APP = path.resolve(import.meta.dirname, "../../../..");

const COPY_FOLDERS = [
  "src/components/marketing",
  "src/features/homepage",
  "src/features/marketing",
  "app/(marketing)/cookies",
  "app/(marketing)/features",
  "app/(marketing)/integrations",
  "app/(marketing)/pricing",
  "app/(marketing)/privacy",
  "app/(marketing)/security",
  "app/(marketing)/terms",
] as const;

const SOURCE_FILE = /\.tsx?$/;
const TEST_FILE = /__tests__|\.test\./;

const sources = COPY_FOLDERS.flatMap((folder) =>
  readdirSync(path.join(WEB_APP, folder), { recursive: true })
    .map((file) => path.join(folder, String(file)))
    .filter((file) => SOURCE_FILE.test(file) && !TEST_FILE.test(file))
).map((file) => ({
  file,
  text: readFileSync(path.join(WEB_APP, file), "utf8"),
}));

const FALSE_CLAIMS = [
  // The licence is SSPL v1 with a commercial restriction.
  /open[\s-]source/i,
  /most\s+popular/i,
  // The API, the CLI and the webhooks are on every plan.
  /API access \(Pro/i,
  // AI triage suggests tags and duplicates. People set the priority.
  /\b(?:AI|Reflet)\b[^."]*\b(?:priority|effort)\b/,
  /no build step/i,
] as const;

const PRICE = /€\s?\d+(?:[.,]\d+)?/g;

const { monthly, yearly } = PLAN_PRICES.pro;
const TRUE_PRICES = new Set(
  [
    PLAN_PRICES.free.monthly,
    monthly,
    yearly,
    monthlyPriceBilledYearly("pro"),
    monthly * MONTHS_PER_YEAR,
    monthly * MONTHS_PER_YEAR - yearly,
  ].map(formatPrice)
);

const wrongPrices = (text: string) =>
  (text.match(PRICE) ?? []).filter(
    (price) => !TRUE_PRICES.has(price.replace(/\s/g, ""))
  );

/** Whether the route is there, and the section it points at. */
const isServed = (href: string): boolean => {
  const [route = "", section] = href.split("#");
  const folder = path.join(WEB_APP, "app/(marketing)", route);
  const files = readdirSync(folder, { recursive: true }).map(String);
  const text = files
    .filter((file) => SOURCE_FILE.test(file))
    .map((file) => readFileSync(path.join(folder, file), "utf8"))
    .join("\n");
  return (
    files.includes("page.tsx") &&
    (section === undefined || text.includes(`id="${section}"`))
  );
};

describe("marketing copy", () => {
  it("reads the pages it is meant to check", () => {
    for (const folder of COPY_FOLDERS) {
      expect(
        sources.some(({ file }) => file.startsWith(folder)),
        folder
      ).toBe(true);
    }
  });

  it.each(FALSE_CLAIMS)("never says %s", (claim) => {
    const guilty = sources.filter(({ text }) => claim.test(text));
    expect(guilty.map(({ file }) => file)).toEqual([]);
  });

  it("states no price the plans do not have", () => {
    const guilty = sources.flatMap(({ file, text }) =>
      wrongPrices(text).map((price) => `${file}: ${price}`)
    );
    expect(guilty).toEqual([]);
  });

  it("would notice a wrong price or a false claim", () => {
    expect(wrongPrices("Pro is €19 a month")).toEqual(["€19"]);
    expect(wrongPrices("€12.50, €150 or €15")).toEqual([]);
    expect(FALSE_CLAIMS.some((claim) => claim.test("Open-source tool"))).toBe(
      true
    );
  });

  it("links to pages and sections that exist", () => {
    const targets = [...FEATURE_STEPS, ...BUILD_ITEMS, ...NOTIFY_ITEMS].flatMap(
      (item) => ("link" in item ? [item.link.href] : [])
    );
    const missing = targets.filter((href) => !isServed(href));
    expect(targets.length).toBeGreaterThan(FEATURE_STEPS.length);
    expect(missing).toEqual([]);
    expect(isServed("/docs/using-reflet#nowhere")).toBe(false);
  });
});
