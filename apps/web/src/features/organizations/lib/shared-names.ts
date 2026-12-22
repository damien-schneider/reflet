/** Names that more than one workspace has. Those need their address to tell apart. */
export const sharedNames = (
  workspaces: readonly { name: string }[]
): ReadonlySet<string> => {
  const seen = new Set<string>();
  const shared = new Set<string>();
  for (const { name } of workspaces) {
    (seen.has(name) ? shared : seen).add(name);
  }
  return shared;
};
