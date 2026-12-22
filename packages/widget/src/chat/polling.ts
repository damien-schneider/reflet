/** Asks again and again while somebody can see the page, and at once when they come back to it. */
export class Polling {
  private readonly run: () => void;
  private everyMs = 0;
  private timer: number | undefined;

  constructor(run: () => void) {
    this.run = run;
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  start(everyMs: number): void {
    this.everyMs = everyMs;
    this.restart();
  }

  destroy(): void {
    window.clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  private restart(): void {
    window.clearInterval(this.timer);
    if (this.everyMs > 0 && !document.hidden) {
      this.timer = window.setInterval(this.run, this.everyMs);
    }
  }

  private readonly onVisibility = (): void => {
    this.restart();
    if (this.everyMs > 0 && !document.hidden) {
      this.run();
    }
  };
}
