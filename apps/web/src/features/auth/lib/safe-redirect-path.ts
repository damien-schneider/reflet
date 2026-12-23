const THIS_SITE = "https://this-site.invalid";

/**
 * Keeps a destination only when a browser would stay on this site for it. The
 * browser decides, not the first characters: it drops tabs and reads a
 * backslash as a slash.
 */
export const safeRedirectPath = (
  path: string | undefined
): string | undefined => {
  if (!(path?.startsWith("/") && URL.canParse(path, THIS_SITE))) {
    return undefined;
  }
  const { origin, pathname } = new URL(path, THIS_SITE);
  return origin === THIS_SITE && !pathname.startsWith("//") ? path : undefined;
};
