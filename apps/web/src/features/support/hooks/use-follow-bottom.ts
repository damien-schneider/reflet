import { useEffect, useRef, useState } from "react";

/** Closer than this to the end counts as reading the newest message. */
const END_ZONE_PX = 72;

/** How far down the newest message is, for a pane and for a whole page. */
const endOf = (thread: HTMLElement, isPage: boolean): number =>
  isPage
    ? Math.max(
        0,
        thread.getBoundingClientRect().bottom +
          window.scrollY -
          window.innerHeight
      )
    : thread.scrollHeight - thread.clientHeight;

/**
 * Keeps the newest message in view for people who are reading it, and leaves
 * the page alone for people who scrolled up. They get `hasNews` instead.
 */
export function useFollowBottom(
  newestId: string | undefined,
  /** The window scrolls, and `viewportRef` goes on the thread inside it. */
  { isPage = false }: { isPage?: boolean } = {}
) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isAtEndRef = useRef(true);
  const [isAtEnd, setIsAtEnd] = useState(true);
  const [seenId, setSeenId] = useState(newestId);
  if (isAtEnd && seenId !== newestId) {
    setSeenId(newestId);
  }

  const scrollToEnd = (behavior: ScrollBehavior = "smooth") => {
    const thread = viewportRef.current;
    if (!thread) {
      return;
    }
    const isCalm = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    (isPage ? window : thread).scrollTo({
      behavior: isCalm ? "instant" : behavior,
      top: endOf(thread, isPage),
    });
  };

  useEffect(() => {
    const thread = viewportRef.current;
    if (!thread) {
      return;
    }
    const scroller = isPage ? window : thread;
    const follow = () => {
      if (isAtEndRef.current) {
        scroller.scrollTo({ behavior: "instant", top: endOf(thread, isPage) });
      }
    };
    const watch = () => {
      const top = isPage ? window.scrollY : thread.scrollTop;
      isAtEndRef.current = endOf(thread, isPage) - top < END_ZONE_PX;
      setIsAtEnd(isAtEndRef.current);
    };
    // a longer thread, an image that loads and a growing composer all count
    const sizes = new ResizeObserver(follow);
    sizes.observe(thread);
    for (const child of thread.children) {
      sizes.observe(child);
    }
    follow();
    scroller.addEventListener("scroll", watch, { passive: true });
    return () => {
      sizes.disconnect();
      scroller.removeEventListener("scroll", watch);
    };
  }, [isPage]);

  return {
    hasNews: !isAtEnd && seenId !== newestId,
    isAtEnd,
    scrollToEnd,
    viewportRef,
  };
}
