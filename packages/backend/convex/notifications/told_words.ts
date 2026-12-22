/** What people read when something happens to what they asked for. The homepage shows the same words. */
export const movedTitle = (stageName: string): string =>
  `Your request moved to ${stageName}`;

export const voteMilestoneTitle = (votes: number): string =>
  `Your request has ${votes} votes`;

export const shippedSubject = (releaseTitle: string): string =>
  `What you asked for shipped: ${releaseTitle}`;
