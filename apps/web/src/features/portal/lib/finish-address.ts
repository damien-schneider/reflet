/** Names the action a sign-in was for, in the address it returns to. */
export const FINISH_PARAM = "finish";

const addressOf = (path: string, search: URLSearchParams): string =>
  search.size > 0 ? `${path}?${search}` : path;

/**
 * Where a sign-in brings them back. It also travels in the emails it sends, so
 * nobody else’s sign-in in this browser carries the action out.
 */
export const returnAddress = (
  path: string,
  search: URLSearchParams,
  actionId: string | null
): string => {
  const next = new URLSearchParams(search);
  next.delete(FINISH_PARAM);
  if (actionId) {
    next.set(FINISH_PARAM, actionId);
  }
  return addressOf(path, next);
};

/** The action is taken: a copied or reloaded address must not name it. */
export const forgetFinishAddress = () => {
  const { hash, pathname, search } = window.location;
  window.history.replaceState(
    null,
    "",
    `${returnAddress(pathname, new URLSearchParams(search), null)}${hash}`
  );
};
