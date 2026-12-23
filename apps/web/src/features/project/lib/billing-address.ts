const PERIOD_PARAM = "period";
const CHECKOUT_PARAM = "checkout";

/**
 * `start` opens Stripe on arrival, for somebody who picked Pro on the site.
 * `success` is what Stripe adds, before its webhook has changed the plan.
 */
type CheckoutStep = "start" | "success";

interface BillingAddress {
  checkout?: CheckoutStep;
  isYearly?: boolean;
}

/** The Billing page as a link inside a workspace: `project/billing?period=…`. */
export const billingPage = ({ checkout, isYearly }: BillingAddress): string => {
  const search = new URLSearchParams();
  if (isYearly !== undefined) {
    search.set(PERIOD_PARAM, isYearly ? "yearly" : "monthly");
  }
  if (checkout) {
    search.set(CHECKOUT_PARAM, checkout);
  }
  return `project/billing?${search}`;
};

/** What the address says. Yearly, unless a person picked monthly. */
export const readBillingAddress = (
  search: Pick<URLSearchParams, "get">
): { checkout: string | null; isYearly: boolean } => ({
  checkout: search.get(CHECKOUT_PARAM),
  isYearly: search.get(PERIOD_PARAM) !== "monthly",
});
