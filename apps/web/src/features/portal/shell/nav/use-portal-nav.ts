import { usePathname } from "next/navigation";
import type { PortalSection } from "@/features/portal/lib/portal-links";
import { portalSectionOf } from "@/features/portal/lib/portal-links";
import type { Portal } from "@/features/portal/lib/portal-request";

export interface PortalNavItem {
  href: string;
  isCurrent: boolean;
  label: string;
  section: PortalSection;
}

/** Only pages with something on them: no status page, no Status link. */
export function usePortalNav(
  { basePath, links, org }: Portal,
  hasStatusPage: boolean
): PortalNavItem[] {
  const current = portalSectionOf(usePathname(), basePath);
  const opensOnRoadmap = org.feedbackSettings?.defaultView === "roadmap";
  const items = [
    {
      href: opensOnRoadmap ? `${links.home}?view=feed` : links.home,
      label: "Feedback",
      section: "feedback",
    },
    { href: links.roadmap, label: "Roadmap", section: "roadmap" },
    { href: links.changelog, label: "Changelog", section: "changelog" },
    ...(hasStatusPage
      ? [{ href: links.status, label: "Status", section: "status" } as const]
      : []),
    ...(org.supportEnabled
      ? [{ href: links.support, label: "Support", section: "support" } as const]
      : []),
  ] as const satisfies readonly Omit<PortalNavItem, "isCurrent">[];
  return items.map((item) => ({
    ...item,
    isCurrent: item.section === current,
  }));
}
