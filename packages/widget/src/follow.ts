/** Close enough to the end to follow new messages. */
const NEAR_END_PX = 80;

/**
 * Keeps the newest message in sight when something is added or grows, unless
 * the visitor went up to read.
 */
export class Follow {
  private isFollowing = true;
  private readonly find: () => HTMLElement | null;

  constructor(view: HTMLElement, find: () => HTMLElement | null) {
    this.find = find;
    view.addEventListener("scroll", () => this.look(), true);
    // A picture gets its height long after the message that holds it.
    view.addEventListener("load", () => this.update(), true);
    view.addEventListener("input", () => this.update());
  }

  /** Goes to the end, wherever the visitor was. */
  restart(): void {
    this.isFollowing = true;
    this.update();
  }

  update(): void {
    const scroll = this.find();
    if (scroll && this.isFollowing) {
      scroll.scrollTop = scroll.scrollHeight;
    }
  }

  private look(): void {
    const scroll = this.find();
    if (scroll) {
      this.isFollowing =
        scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight <
        NEAR_END_PX;
    }
  }
}
