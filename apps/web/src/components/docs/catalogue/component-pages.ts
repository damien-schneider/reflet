import type { DocsPages } from "@/components/docs/catalogue/docs-page-entry";

const REGISTRY_SECTIONS = [
  { id: "preview", label: "Preview" },
  { id: "installation", label: "Install" },
  { id: "usage", label: "Use it" },
  { id: "features", label: "Behavior and limits" },
  { id: "api-reference", label: "Parts and props" },
] as const;

export const COMPONENT_PAGES = {
  feedbackCard: {
    href: "/docs/components/feedback-cards/sweep-corner",
    label: "Feedback card",
    sections: REGISTRY_SECTIONS,
    summary:
      "A card for one request, with the votes in its corner. Votes stay in React state until your app saves them.",
    title: "Sweep corner feedback card",
  },
  installation: {
    href: "/docs/components/installation",
    label: "Installation",
    sections: [
      { id: "prerequisites", label: "Prepare your app", terms: "shadcn" },
      { id: "install", label: "Install and render", terms: "npx shadcn add" },
      { id: "reflet-data", label: "Connect your data" },
    ],
    summary:
      "The registry copies React components into your project. They show the data you give them, and need no account and no key.",
    title: "Install a component",
  },
  milestones: {
    href: "/docs/components/milestone-views",
    label: "Milestone views",
    sections: [
      { id: "preview", label: "Horizontal track" },
      { id: "data", label: "Prepare the milestones" },
      { id: "limits", label: "Behavior and limits" },
    ],
    summary:
      "Show what is planned now, next and later. The view draws the data you give it. It does not fetch a roadmap or work out dates.",
  },
  overview: {
    href: "/docs/components",
    label: "Overview",
    sections: [
      { id: "get-started", label: "Get started" },
      { id: "feedback-cards", label: "Feedback card" },
      { id: "milestone-views", label: "Milestone views" },
    ],
    summary:
      "React components you copy into your app through the shadcn registry. The code is yours, and so are the data and what you save.",
    title: "Components",
  },
  theming: {
    href: "/docs/components/theming",
    label: "Theming",
    sections: [
      { id: "variables", label: "Theme tokens" },
      { id: "customizing", label: "Change the installed code" },
      { id: "dark-mode", label: "Dark mode and accessibility" },
    ],
    summary:
      "Registry components use the Tailwind theme of your app. They render in your page, so they inherit its styles.",
  },
  track: {
    href: "/docs/components/milestone-views/track",
    label: "Milestone track",
    sections: REGISTRY_SECTIONS,
    summary:
      "Milestones on three time horizons, with details for the one people pick. Your app supplies the data and the empty and loading states.",
    title: "Horizontal milestone track",
  },
} as const satisfies DocsPages;
