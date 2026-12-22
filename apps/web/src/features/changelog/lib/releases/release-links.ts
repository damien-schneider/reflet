export interface ChangelogLinks {
  billing: string;
  emailReport: string;
  embed: string;
  github: string;
  list: string;
  members: string;
  new: string;
  /** What customers read. */
  public: string;
  settings: string;
  /** The settings with the first questions open. */
  setup: string;
}

export const changelogLinks = (orgSlug: string): ChangelogLinks => {
  const base = `/dashboard/${orgSlug}`;
  return {
    billing: `${base}/project/billing`,
    emailReport: `${base}/changelog/email-analytics`,
    embed: `${base}/changelog/embed`,
    github: `${base}/project/github`,
    list: `${base}/changelog`,
    members: `${base}/project/members`,
    new: `${base}/changelog/new`,
    public: `/${orgSlug}/changelog`,
    settings: `${base}/changelog/settings`,
    setup: `${base}/changelog/settings?setup=1`,
  };
};

export const editReleaseHref = (orgSlug: string, releaseId: string): string =>
  `/dashboard/${orgSlug}/changelog/${releaseId}/edit`;

/** Release emails and the feed link to the same anchor. */
export const publicReleaseHref = (orgSlug: string, releaseId: string): string =>
  `/${orgSlug}/changelog#release-${releaseId}`;
