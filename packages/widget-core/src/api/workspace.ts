declare const __SITE_URL__: string;

/** Who the widget speaks for. */
export interface Workspace {
  logo?: string | null;
  name: string;
  slug: string;
}

/** A page of the public board, once we know which board it is. */
export const boardUrl = (
  workspace: Workspace | null,
  page = ""
): string | null =>
  workspace
    ? `${__SITE_URL__}/${encodeURIComponent(workspace.slug)}${page}`
    : null;
