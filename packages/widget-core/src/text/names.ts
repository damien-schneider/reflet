const PICTURE = /^(?:https?:\/\/|data:image\/)/;

/** Anything else than a picture on the web is left out. */
export const isPicture = (url: string | null | undefined): url is string =>
  typeof url === "string" && PICTURE.test(url);

/** Stands in for a missing picture. */
export const initialOf = (name: string | null | undefined): string =>
  [...(name?.trim() ?? "")][0]?.toUpperCase() ?? "?";
