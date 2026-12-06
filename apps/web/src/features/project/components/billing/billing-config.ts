import type { Plan } from "./billing-types";

export const PLANS: Plan[] = [
  {
    description: "For individuals and small teams getting started",
    features: [
      { included: true, label: "Up to 3 team members" },
      { included: true, label: "100 feedback items" },
      { included: true, label: "Public roadmap & changelog" },
      { included: true, label: "REST API & webhooks" },
      { included: true, label: "Logo upload" },
      { included: false, label: "Custom domains" },
      { included: false, label: "Custom colors & styling" },
      { included: false, label: "Emails to subscribers when you ship" },
      { included: false, label: "Remove Reflet branding" },
      { included: false, label: "Priority support" },
    ],
    id: "free",
    name: "Free",
    prices: [{ amount: 0, currency: "€", interval: "monthly", priceKey: null }],
  },
  {
    badge: "Most popular",
    description: "For growing teams that need more power",
    features: [
      { highlight: true, included: true, label: "Unlimited team members" },
      { highlight: true, included: true, label: "5,000 feedback items" },
      { included: true, label: "Public roadmap & changelog" },
      { included: true, label: "REST API & webhooks" },
      { included: true, label: "Logo upload" },
      { highlight: true, included: true, label: "Custom domains" },
      { highlight: true, included: true, label: "Custom colors & styling" },
      { included: true, label: "Emails to subscribers when you ship" },
      { included: true, label: "Remove Reflet branding" },
      { included: true, label: "Priority support" },
    ],
    highlighted: true,
    id: "pro",
    name: "Pro",
    prices: [
      {
        amount: 15,
        currency: "€",
        interval: "monthly",
        priceKey: "proMonthly",
      },
      {
        amount: 150,
        currency: "€",
        interval: "yearly",
        priceKey: "proYearly",
        savings: 30,
      },
    ],
  },
];
