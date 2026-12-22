interface AnsweredRequest {
  asker: string;
  id: string;
  title: string;
}

interface ReleaseNote {
  /** The pull request the line was drafted from. */
  pullRequest: number;
  /** The request Reflet matched it with, if somebody asked. */
  request: AnsweredRequest | null;
  text: string;
}

export const RELEASE = { title: "Dark mode is here", version: "4.2" } as const;

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    pullRequest: 512,
    request: {
      asker: "Sofia",
      id: "dark-mode",
      title: "Dark mode for the dashboard",
    },
    text: "The dashboard follows your device from light to dark, or stays the way you set it.",
  },
  {
    pullRequest: 518,
    request: {
      asker: "Lucas",
      id: "csv",
      title: "Export the roadmap to CSV",
    },
    text: "Export the roadmap to CSV, with votes and stages.",
  },
  {
    pullRequest: 521,
    request: null,
    text: "Pages open faster on slow connections.",
  },
];

/** The askers of the requests that stay linked, in the order of the notes. */
export const askersOf = (unlinkedIds: readonly string[]): string[] =>
  RELEASE_NOTES.flatMap(({ request }) =>
    request && !unlinkedIds.includes(request.id) ? [request.asker] : []
  );

/** Who gets an email: "Sofia, Lucas and everyone who voted". */
export const emailedPeople = (askers: readonly string[]): string => {
  const [first, ...others] = askers;
  if (!first) {
    return "Your changelog subscribers, and nobody who asked";
  }
  return `${[first, ...others].join(", ")} and the people who voted or follow`;
};
