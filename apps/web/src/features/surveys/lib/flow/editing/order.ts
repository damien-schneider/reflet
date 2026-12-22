/** The same list with one item a step earlier (-1) or later (1). */
export const withMoved = <Id extends string>(
  ids: readonly Id[],
  id: Id,
  offset: -1 | 1
): Id[] | null => {
  const from = ids.indexOf(id);
  const neighbour = ids[from + offset];
  if (from === -1 || neighbour === undefined) {
    return null;
  }
  return ids.map((current) => {
    if (current === id) {
      return neighbour;
    }
    return current === neighbour ? id : current;
  });
};
