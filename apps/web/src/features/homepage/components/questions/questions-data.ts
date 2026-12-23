import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { NOT_COUNTED } from "@/features/homepage/components/pricing/pricing-plans";

/** Shown on the homepage and given to search engines: one list for both. */
export const COMMON_QUESTIONS = [
  {
    answer:
      "No. Anyone in your app can send a report. To vote, comment or follow, your app signs them in, or they use a Reflet account on your public board.",
    question: "Do my users need an account?",
  },
  {
    answer:
      "No. It suggests tags and spots the same request asked twice. Your team sets the priority, chooses what goes public and what gets built.",
    question: "Does AI decide for my team?",
  },
  {
    answer:
      "On every plan the release appears in What’s New in your app and on your changelog. On Pro, whoever posted, voted or followed also gets an email, as long as they have a Reflet account or your app signed them in with an email.",
    question: "Who is told when something ships?",
  },
  {
    answer: `No new ones come in, from your board, your app or your team, until you clear some or move to Pro. Nothing you already have is deleted. ${NOT_COUNTED}`,
    question: `What happens at ${PLAN_LIMITS.free.maxFeedback} requests on Free?`,
  },
  {
    answer:
      "Yes. One script tag adds the widget to any site. Drawing on the screenshot and pointing at an element need the React SDK.",
    question: "Does it work without React?",
  },
  {
    answer:
      "Yes. The source is on GitHub under a source-available license. Run it on your own servers, or read the code before you trust it with your users.",
    question: "Can I host Reflet myself?",
  },
] as const;
