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

interface ComparedPair {
  firstId: string;
  /** One of the pairs Reflet found, on the way through all of them. */
  isQueued?: boolean;
  secondId?: string;
}

export const compareHref = (slug: string, pair?: ComparedPair): string => {
  const base = `/dashboard/${slug}/feedback/duplicates`;
  if (!pair) {
    return base;
  }
  const params = new URLSearchParams({ a: pair.firstId });
  if (pair.secondId) {
    params.set("b", pair.secondId);
  }
  if (pair.isQueued) {
    params.set("queue", "1");
  }
  return `${base}?${params}`;
};

export const membersHref = (slug: string): string =>
  `/dashboard/${slug}/project/members`;

/** Where "Approve requests first" is switched on and off. */
export const requestDefaultsHref = (slug: string): string =>
  `/dashboard/${slug}/project/general`;
