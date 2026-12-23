/** Whether a page of the dashboard belongs to this workspace. */
export const isWorkspacePage = (pathname: string, slug: string): boolean =>
  `${pathname}/`.startsWith(`/dashboard/${slug}/`);

/** The same page after the workspace got another address, if it is one of its. */
export const movedPage = (
  pathname: string,
  { from, to }: { from: string; to: string }
): string | null =>
  from !== to && isWorkspacePage(pathname, from)
    ? `/dashboard/${to}${pathname.slice(`/dashboard/${from}`.length)}`
    : null;
