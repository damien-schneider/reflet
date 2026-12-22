export const MARKETING_MAIN_ID = "main-content";

/** Signed-out visitors meet the sign-in form here, everybody else their app. */
export const START_HREF = "/dashboard";

/** The same, then the page where Pro is paid, with the period picked here. */
const START_PRO_HREF = "/dashboard/start-pro";

export const startPlanHref = (
  tier: "free" | "pro",
  isYearly: boolean
): string =>
  tier === "pro"
    ? `${START_PRO_HREF}/${isYearly ? "yearly" : "monthly"}`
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
