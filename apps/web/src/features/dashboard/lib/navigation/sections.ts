import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import type {
  PageEntry,
  SectionEntry,
  SectionGroup,
} from "@/features/dashboard/lib/navigation/section-table";
import { SECTION_TABLE } from "@/features/dashboard/lib/navigation/section-table";

export const GROUP_LABELS = {
  decide: "Decide",
  hear: "Hear",
  manage: "Manage",
  tell: "Tell",
} as const satisfies Record<SectionGroup, string>;

export interface SectionPage extends Omit<PageEntry, "path" | "prefix"> {
  href: string;
  label: string;
  prefix: string;
}

export interface Section extends Omit<SectionEntry, "pages"> {
  href: string;
  pages: readonly SectionPage[];
}

const toPage = (base: string, { path, prefix, ...page }: PageEntry) => ({
  ...page,
  href: `${base}${path}`,
  label: PAGE_NAMES[path],
  prefix: `${base}${prefix ?? path}/`,
});

/** What this person can open in this workspace, in the order of the rail. */
export const workspaceSections = ({
  isAdmin,
  slug,
}: {
  isAdmin: boolean;
  slug: string;
}): Section[] => {
  const base = `/dashboard/${slug}`;
  const isVisible = ({ adminOnly }: { adminOnly?: boolean }) =>
    isAdmin || !adminOnly;
  return SECTION_TABLE.filter(isVisible).flatMap((section) => {
    const pages = section.pages
      .filter(isVisible)
      .map((page) => toPage(base, page));
    const [first] = pages;
    return first ? [{ ...section, href: first.href, pages }] : [];
  });
};

export const sectionsIn = (
  sections: readonly Section[],
  group: SectionGroup
): Section[] => sections.filter((section) => section.group === group);

/** The longest address wins: Review is under Feedback, and is its own page. */
export const findActivePage = (
  pages: readonly SectionPage[],
  pathname: string
): SectionPage | undefined => {
  const owners = pages.filter(
    ({ href, prefix }) => pathname === href || pathname.startsWith(prefix)
  );
  return owners.toSorted((a, b) => b.prefix.length - a.prefix.length)[0];
};

export const findActiveSection = (
  sections: readonly Section[],
  pathname: string
): Section | undefined =>
  sections.find((section) => findActivePage(section.pages, pathname));

/** Pages of the dashboard that belong to you, not to a workspace. */
const PERSONAL_PAGES: ReadonlySet<string | undefined> = new Set([
  "account",
  "start-pro",
  "workspaces",
]);

export const isPersonalPage = (pathname: string): boolean =>
  PERSONAL_PAGES.has(pathname.split("/")[2]);
