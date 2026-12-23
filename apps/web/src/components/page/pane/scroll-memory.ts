/** Where each address was left, for as long as the tab lives. */
const positions = new Map<string, number>();

interface Visit {
  address: string;
  path: string;
  /** Where to return to. 0 starts at the top. */
  top: number;
}

let visit: Visit = { address: "", path: "", top: 0 };
/** The address the browser's back or forward button is on its way to. */
let traversedTo: string | null = null;

/** `/dashboard/acme` has every page of the workspace below it. */
const HOME_DEPTH = 3;

const addressNow = (): string =>
  window.location.pathname + window.location.search;

const isBelow = (path: string, parent: string): boolean =>
  parent.split("/").length > HOME_DEPTH && path.startsWith(`${parent}/`);

/**
 * Called when the back or forward button is pressed, before the router draws the
 * page. A `popstate` listener hears of it too late: a page that is still in the
 * router's memory is drawn before the second listener runs.
 */
export const startTraversal = (): void => {
  traversedTo = addressNow();
};

/**
 * Called when a page appears, and says where to scroll. Going back, or up from
 * something the page listed, returns to where it was left. Any other way in
 * starts at the top. A skeleton and the page after it are the same visit.
 */
export const enterPage = (): number => {
  const address = addressNow();
  const path = window.location.pathname;
  const isTraversal = traversedTo === address;
  traversedTo = null;
  if (isTraversal || visit.address !== address) {
    const isReturn = isTraversal || isBelow(visit.path, path);
    const top = isReturn ? (positions.get(address) ?? 0) : 0;
    visit = { address, path, top };
  }
  return visit.top;
};

/** The page is back in place, or somebody scrolled it themselves. */
export const settlePage = (): void => {
  visit = { ...visit, top: 0 };
};

export const leavePositionAt = (top: number): void => {
  positions.set(addressNow(), top);
};
