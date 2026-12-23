const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=file])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Keeps the keyboard inside an open panel, and gives it back where it was. */
export class ModalFocus {
  private readonly root: ShadowRoot;
  private readonly host: HTMLElement;
  private readonly onLeave: (by: "escape" | "outside") => void;
  private readonly inerted: HTMLElement[] = [];
  private panel: HTMLElement | null = null;
  private previous: HTMLElement | null = null;

  /** `onLeave` runs when somebody presses Escape or the page around the panel. */
  constructor(
    root: ShadowRoot,
    host: HTMLElement,
    onLeave: (by: "escape" | "outside") => void
  ) {
    this.root = root;
    this.host = host;
    this.onLeave = onLeave;
  }

  /** `first` gets the focus; without it, the first control of the panel does. */
  attach(panel: HTMLElement, first?: HTMLElement | null): void {
    const wasActive = this.panel !== null;
    this.panel = panel;
    if (!wasActive) {
      this.previous =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      this.inertPage();
      document.addEventListener("keydown", this.onKeyDown, true);
      document.addEventListener("pointerdown", this.onPointerDown, true);
    }
    if (!(wasActive && this.root.activeElement)) {
      this.focus(first);
    }
  }

  /** `fallback` gets the focus when what had it is gone. */
  release(fallback?: HTMLElement | null): void {
    if (!this.panel) {
      return;
    }
    this.panel = null;
    document.removeEventListener("keydown", this.onKeyDown, true);
    document.removeEventListener("pointerdown", this.onPointerDown, true);
    for (const element of this.inerted) {
      element.inert = false;
    }
    this.inerted.length = 0;
    const { previous } = this;
    this.previous = null;
    // The page only sees our host element, never the launcher inside it.
    const isOnPage =
      previous?.isConnected &&
      previous !== document.body &&
      previous !== this.host;
    (isOnPage ? previous : fallback)?.focus();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && !event.isComposing) {
      event.preventDefault();
      this.onLeave("escape");
    } else if (event.key === "Tab") {
      this.wrapTab(event);
    }
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!event.composedPath().includes(this.host)) {
      this.onLeave("outside");
    }
  };

  private controls(): HTMLElement[] {
    return this.panel
      ? [...this.panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
      : [];
  }

  private focus(first?: HTMLElement | null): void {
    const target = first ?? this.controls()[0] ?? this.panel;
    if (target && target === this.panel) {
      target.tabIndex = -1;
    }
    target?.focus();
  }

  private wrapTab(event: KeyboardEvent): void {
    const controls = this.controls();
    const first = controls[0];
    const last = controls.at(-1);
    if (!(first && last)) {
      return;
    }
    const active = this.root.activeElement;
    const [edge, next] = event.shiftKey ? [first, last] : [last, first];
    if (!active || active === edge || active === this.panel) {
      event.preventDefault();
      next.focus();
    }
  }

  private inertPage(): void {
    for (const child of document.body.children) {
      if (child !== this.host && child instanceof HTMLElement && !child.inert) {
        child.inert = true;
        this.inerted.push(child);
      }
    }
  }
}
