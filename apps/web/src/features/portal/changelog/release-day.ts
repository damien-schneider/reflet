const DAY = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** "January 8, 2027". The same day in the page, the feed and the emails. */
export const releaseDay = (publishedAt: number): string =>
  DAY.format(publishedAt);
