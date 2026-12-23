/**
 * An item, or what took its place when it is gone: the next one that is still
 * there, or the one before it at the end.
 */
export const closestInOrder = <Item>(
  order: readonly Item[],
  item: Item,
  isThere: (candidate: Item) => boolean
): Item | undefined => {
  const at = order.indexOf(item);
  const others =
    at === -1 ? [] : [...order.slice(at + 1), ...order.slice(0, at).reverse()];
  return [item, ...others].find(isThere);
};
