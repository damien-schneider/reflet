export const requestsHref = (slug: string): string => `/dashboard/${slug}`;

/** This address is in notification emails: it never changes. */
export const requestHref = (slug: string, requestId: string): string =>
  `/dashboard/${slug}/feedback/${requestId}`;

export const boardHref = (slug: string): string => `/dashboard/${slug}/roadmap`;

export const reviewHref = (slug: string, requestId?: string): string => {
  const base = `/dashboard/${slug}/feedback/review`;
  return requestId ? `${base}?${new URLSearchParams({ id: requestId })}` : base;
};

export const trashHref = (slug: string): string => `/dashboard/${slug}/trash`;

export const compareHref = (
  slug: string,
  pair?: { firstId: string; secondId?: string }
): string => {
  const base = `/dashboard/${slug}/feedback/duplicates`;
  if (!pair) {
    return base;
  }
  const params = new URLSearchParams({ a: pair.firstId });
  if (pair.secondId) {
    params.set("b", pair.secondId);
  }
  return `${base}?${params}`;
};

export const membersHref = (slug: string): string =>
  `/dashboard/${slug}/project/members`;

/** Where "Approve requests first" is switched on and off. */
export const requestDefaultsHref = (slug: string): string =>
  `/dashboard/${slug}/project/general`;
