import { pageAt } from "@/features/dashboard/lib/navigation/page-names";
import { isPersonalPage } from "@/features/dashboard/lib/navigation/sections";

/** Your own pages, by the word that follows /dashboard. */
const PERSONAL_NAMES: Partial<Record<string, string>> = {
  account: "Your account",
  "start-pro": "Create a workspace",
};

export interface TabName {
  /** The page is about one request, release or survey, and says which. */
  isAboutOneThing: boolean;
  name: string;
}

/** What the browser tab says about an address of the dashboard. */
export const tabNameAt = (pathname: string): TabName => {
  const [, , first] = pathname.split("/");
  if (!first || isPersonalPage(pathname)) {
    return {
      isAboutOneThing: false,
      name: PERSONAL_NAMES[first ?? ""] ?? "Workspaces",
    };
  }
  return pageAt(pathname) ?? { isAboutOneThing: false, name: "Page not found" };
};
