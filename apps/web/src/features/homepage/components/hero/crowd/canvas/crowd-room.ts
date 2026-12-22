interface CrowdRoomListeners {
  /** The card has another size, and so another place. */
  onCard: () => void;
  /** Everything may stand somewhere else. */
  onRoom: () => void;
}

/** Tells when the page around the crowd was laid out anew. */
export function observeCrowdRoom(
  room: HTMLElement,
  { onCard, onRoom }: CrowdRoomListeners
) {
  const roomSize = new ResizeObserver(onRoom);
  const cardSize = new ResizeObserver(onCard);
  let isObserved = true;

  roomSize.observe(room);
  const card = room.querySelector('[data-crowd="card"]');
  if (card) {
    cardSize.observe(card);
  }
  document.fonts.ready.then(
    () => {
      if (isObserved) {
        onRoom();
      }
    },
    () => undefined
  );
  return () => {
    isObserved = false;
    roomSize.disconnect();
    cardSize.disconnect();
  };
}
