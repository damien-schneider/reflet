import { tabNameAt } from "@/features/dashboard/lib/navigation/tab-name";
import { pageTitle } from "@/lib/page-title";

interface FrameTitleProps {
  /** Until the page is on screen, a request is only "Request". */
  hasPage?: boolean;
  pathname: string;
  workspace?: string;
}

/**
 * Names the browser tab, which is also what a screen reader hears when the page
 * changes. A page about one thing names it instead, through its TopBar.
 */
export function FrameTitle({
  hasPage = false,
  pathname,
  workspace,
}: FrameTitleProps) {
  const { isAboutOneThing, name } = tabNameAt(pathname);
  return hasPage && isAboutOneThing ? null : (
    <title>{pageTitle(name, workspace)}</title>
  );
}
