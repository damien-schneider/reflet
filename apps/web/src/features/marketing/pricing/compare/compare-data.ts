import type { PlanTier } from "@reflet/backend/convex/billing/plan_limits";
import { PLAN_LIMITS } from "@reflet/backend/convex/billing/plan_limits";
import { SUPPORT_EMAIL } from "@reflet/backend/convex/shared/constants";
import { NOT_COUNTED } from "@/features/homepage/components/pricing/pricing-plans";
import { countOf } from "@/lib/count-words";

/** Text for an amount, `true` for "included", `false` for "not included". */
export type CompareCell = boolean | string;

export interface CompareRow {
  hint?: string;
  label: string;
  plans: Record<PlanTier, CompareCell>;
}

export interface CompareGroup {
  label: string;
  rows: readonly CompareRow[];
}

const COUNT = new Intl.NumberFormat("en");

const amount = (value: number) =>
  Number.isFinite(value) ? COUNT.format(value) : "Unlimited";

const minutes = (value: number) => countOf(value, "minute");

const EVERY_PLAN = { free: true, pro: true } as const;

/** Reads the cell of each plan from the limits the backend enforces. */
function fromLimits(
  read: (limits: (typeof PLAN_LIMITS)[PlanTier]) => CompareCell
) {
  return { free: read(PLAN_LIMITS.free), pro: read(PLAN_LIMITS.pro) };
}

export const COMPARE_GROUPS: readonly CompareGroup[] = [
  {
    label: "Team",
    rows: [
      {
        label: "Teammates",
        plans: fromLimits(({ maxMembers }) => amount(maxMembers)),
      },
      {
        hint: NOT_COUNTED,
        label: "Requests on your board",
        plans: fromLimits(({ maxFeedback }) => amount(maxFeedback)),
      },
    ],
  },
  {
    label: "Collect",
    rows: [
      {
        hint: "Screenshots everywhere. Drawing and the element picker on React.",
        label: "In-app widget and React SDK",
        plans: EVERY_PLAN,
      },
      {
        hint: "Seven kinds of question, in your app or behind a link.",
        label: "Surveys",
        plans: EVERY_PLAN,
      },
      {
        hint: "Conversations with the people using your app.",
        label: "Support inbox",
        plans: EVERY_PLAN,
      },
      {
        hint: "On Free, people with a verified email get a short notice instead.",
        label: "Support replies by email from your domain",
        plans: fromLimits(({ supportEmailDomain }) => supportEmailDomain),
      },
    ],
  },
  {
    label: "Sort and plan",
    rows: [
      {
        hint: "Tags, spam and the same request asked twice.",
        label: "AI triage",
        plans: EVERY_PLAN,
      },
      { label: "Public board and roadmap", plans: EVERY_PLAN },
      {
        hint: "Issues in, and a merged pull request ships the request it mentions.",
        label: "GitHub sync",
        plans: EVERY_PLAN,
      },
    ],
  },
  {
    label: "Ship and tell",
    rows: [
      { label: "Changelog and What’s New in your app", plans: EVERY_PLAN },
      {
        label: "Emails to changelog subscribers",
        plans: fromLimits(({ releaseEmails }) => releaseEmails),
      },
      {
        hint: "Whoever posted, voted or followed, when Reflet has their email.",
        label: "Emails to the people who asked",
        plans: fromLimits(({ releaseEmails }) => releaseEmails),
      },
    ],
  },
  {
    label: "Make it yours",
    rows: [
      { label: "Your logo", plans: EVERY_PLAN },
      {
        label: "Your colors and styling",
        plans: fromLimits(({ customBranding }) => customBranding),
      },
      {
        label: "Your own domain",
        plans: fromLimits(({ customDomain }) => customDomain),
      },
      {
        label: "No Reflet branding",
        plans: fromLimits(({ customBranding }) => customBranding),
      },
    ],
  },
  {
    label: "Build on it",
    rows: [
      { label: "REST API and webhooks", plans: EVERY_PLAN },
      { label: "CLI for coding agents", plans: EVERY_PLAN },
    ],
  },
  {
    label: "Status page",
    rows: [
      {
        label: "Uptime monitors",
        plans: fromLimits(({ maxMonitors }) => amount(maxMonitors)),
      },
      {
        label: "Checks every",
        plans: fromLimits(({ minCheckIntervalMinutes }) =>
          minutes(minCheckIntervalMinutes)
        ),
      },
      {
        hint: "Incidents and planned maintenance, by email to subscribers.",
        label: "Public status page",
        plans: EVERY_PLAN,
      },
    ],
  },
  {
    label: "Help",
    rows: [
      {
        hint: `Write to ${SUPPORT_EMAIL}. Teams on Pro are answered first.`,
        label: "Priority support",
        plans: fromLimits(({ prioritySupport }) => prioritySupport),
      },
    ],
  },
];

const isDifferent = ({ plans }: CompareRow) => plans.free !== plans.pro;

/** What Pro adds, without the rows both plans share. */
export const COMPARE_DIFFERENCES: readonly CompareGroup[] = COMPARE_GROUPS.map(
  ({ label, rows }) => ({
    label,
    rows: rows.filter(isDifferent),
  })
).filter(({ rows }) => rows.length > 0);
