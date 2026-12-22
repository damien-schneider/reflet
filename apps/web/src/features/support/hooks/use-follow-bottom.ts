import { useEffect, useRef, useState } from "react";

/** Closer than this to the end counts as reading the newest message. */
const END_ZONE_PX = 72;

/**
 * Keeps the newest message in view for people who are reading it, and leaves
 * the page alone for people who scrolled up. They get `hasNews` instead.
 */
export function useFollowBottom(newestId: string | undefined) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isAtEndRef = useRef(true);
  const [isAtEnd, setIsAtEnd] = useState(true);
  const [seenId, setSeenId] = useState(newestId);
  if (isAtEnd && seenId !== newestId) {
    setSeenId(newestId);
  }

  const scrollToEnd = (behavior: ScrollBehavior = "smooth") => {
    const viewport = viewportRef.current;
    const isCalm = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    viewport?.scrollTo({
      behavior: isCalm ? "instant" : behavior,
      top: viewport.scrollHeight,
    });
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }
    const follow = () => {
      if (isAtEndRef.current) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    };
    const watch = () => {
      const { clientHeight, scrollHeight, scrollTop } = viewport;
      isAtEndRef.current =
        scrollHeight - scrollTop - clientHeight < END_ZONE_PX;
      setIsAtEnd(isAtEndRef.current);
    };
    // a longer thread, an image that loads and a growing composer all count
    const sizes = new ResizeObserver(follow);
    sizes.observe(viewport);
    for (const child of viewport.children) {
      sizes.observe(child);
    }
    follow();
    viewport.addEventListener("scroll", watch, { passive: true });
    return () => {
      sizes.disconnect();
      viewport.removeEventListener("scroll", watch);
    };
  }, []);

  return {
    hasNews: !isAtEnd && seenId !== newestId,
    isAtEnd,
    scrollToEnd,
    viewportRef,
  };
}
