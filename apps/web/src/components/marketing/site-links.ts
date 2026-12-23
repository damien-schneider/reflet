import { authPath } from "@/features/auth/lib/auth-trip";

export const MARKETING_MAIN_ID = "main-content";

/** The form for both. Whoever is signed in already goes straight to their app. */
export const START_HREF = authPath("sign-in");

/** For Pro, on to the page where it is paid, with the period picked here. */
export const startPlanHref = (
  tier: "free" | "pro",
  isYearly: boolean
): string =>
  tier === "pro"
    ? authPath("sign-in", {
        redirectTo: `/dashboard/start-pro/${isYearly ? "yearly" : "monthly"}`,
      })
    : START_HREF;

export const GITHUB_URL = "https://github.com/damien-schneider/reflet";

interface SiteLink {
  href: string;
  label: string;
}

export const NAVIGATION_LINKS: readonly SiteLink[] = [
  { href: "/features", label: "Features" },
  { href: "/integrations", label: "Integrations" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
];

export const FOOTER_GROUPS: readonly {
  label: string;
  links: readonly SiteLink[];
}[] = [
  {
    label: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/integrations", label: "Integrations" },
      { href: "/pricing", label: "Pricing" },
      { href: "/blog", label: "Blog" },
    ],
  },
  {
    label: "Developers",
    links: [
      { href: "/docs", label: "Documentation" },
      { href: "/docs/widget", label: "Widget" },
      { href: "/docs/sdk", label: "React SDK" },
      { href: "/docs/cli", label: "CLI" },
      { href: "/docs/api", label: "REST API" },
    ],
  },
  {
    label: "Company",
    links: [
      { href: "/security", label: "Security" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: "/cookies", label: "Cookies" },
      { href: GITHUB_URL, label: "GitHub" },
    ],
  },
];

/** A page and everything below it. */
export function isCurrentPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
