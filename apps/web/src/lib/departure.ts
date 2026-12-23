interface Stay {
  onLeave: () => void;
  pathname: string;
}

/** Who wants to know that the person leaves the page they are on. */
const stays = new Set<Stay>();
/** The last way somebody went. On its way for as long as the address is `from`. */
let trip = { from: "", to: "" };

/**
 * Called by the router the moment somebody goes somewhere: a link, the way back
 * or the app itself. The next page can take seconds, and they left already.
 */
export const announceDeparture = (address: string): void => {
  const { href: from } = window.location;
  const { href: to, pathname } = new URL(address, from);
  trip = { from, to };
  for (const stay of stays) {
    if (stay.pathname !== pathname) {
      stays.delete(stay);
      stay.onLeave();
    }
  }
};

/** Calls `onLeave` once, when the person goes to another page than this one. */
export const onDeparture = (onLeave: () => void): (() => void) => {
  const stay = { onLeave, pathname: window.location.pathname };
  stays.add(stay);
  return () => stays.delete(stay);
};

/** The page they chose: the next one while it loads, else the one they see. */
export const chosenAddress = (): URL => {
  const { href } = window.location;
  return new URL(href === trip.from ? trip.to : href);
};
