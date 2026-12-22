import {
  PLAN_LIMITS,
  PLAN_PRICES,
} from "@reflet/backend/convex/billing/plan_limits";
import { formatPrice } from "@/features/homepage/components/pricing/pricing-plans";

const { free, pro } = PLAN_LIMITS;

/** What people ask before they pay. Shown on /pricing and given to search engines. */
export const PRICING_QUESTIONS = [
  {
    answer: `Your public board stops taking new posts until you clear some or move to Pro, which holds ${pro.maxFeedback.toLocaleString("en")}. Nothing you already have is deleted, and the trash doesn’t count.`,
    question: `What happens at ${free.maxFeedback} requests on Free?`,
  },
  {
    answer:
      "No. The widget and the API keep taking reports from your app. Only new posts on your public board and from your dashboard wait until there is room.",
    question: "Do I lose reports from my app when the limit is reached?",
  },
  {
    answer:
      "No. Free asks for no card and has no end date. You only enter one when you move to Pro.",
    question: "Do I need a card to start?",
  },
  {
    answer: `No. Pro is ${formatPrice(PLAN_PRICES.pro.monthly)} a month for the whole workspace, or ${formatPrice(PLAN_PRICES.pro.yearly)} a year, however many teammates you invite. The people who send you feedback are never counted.`,
    question: "Do I pay per person?",
  },
  {
    answer:
      "Yes, at any time, from the billing page of your workspace. You keep Pro until the end of the period you paid for, then the workspace goes back to Free.",
    question: "Can I cancel?",
  },
  {
    answer:
      "Your requests, releases and conversations all stay. Your colours, your domain and the emails that go out with a release stop, and new posts wait until your board is under the Free limit.",
    question: "What happens to my data if I go back to Free?",
  },
] as const;
