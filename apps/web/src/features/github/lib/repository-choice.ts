export interface Repository {
  defaultBranch: string;
  description: string | null;
  fullName: string;
  id: string;
  isPrivate: boolean;
  name: string;
}

const SEPARATORS = /[-_./\s]+/;

/** Every word has to be somewhere in the name, so "acme app" finds acme/mobile-app. */
export function isRepositoryMatch(
  repository: Repository,
  query: string
): boolean {
  const name = repository.fullName.toLowerCase();
  return query
    .toLowerCase()
    .split(SEPARATORS)
    .every((word) => name.includes(word));
}
