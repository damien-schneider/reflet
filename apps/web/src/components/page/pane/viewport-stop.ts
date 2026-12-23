/**
 * Leaves it to the browser whether a pane that scrolls is a stop for Tab: yes
 * when nothing in it can be focused, no when its links and buttons lead through
 * it. Control UI always makes it one, without a name, and rings the whole page.
 */
export const VIEWPORT_STOP = { tabIndex: undefined } as const;
