/** The address without its query: that is where tokens and emails hide. */
export const pageUrl = (): string => {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}`;
};
