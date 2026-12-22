/** Keeps a destination only when it is a path on this site. */
export const safeRedirectPath = (
  path: string | undefined
): string | undefined =>
  path?.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\")
    ? path
    : undefined;
