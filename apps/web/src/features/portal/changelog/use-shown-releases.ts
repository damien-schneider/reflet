"use client";

import { useEffect, useState } from "react";

const FIRST_RELEASES = 10;
const ANCHOR = "#release-";

/** Emails and feeds link to `#release-<id>`, however old the release is. */
const linkedPlace = (ids: readonly string[]): number =>
  window.location.hash.startsWith(ANCHOR)
    ? ids.indexOf(window.location.hash.slice(ANCHOR.length))
    : -1;

/** How many releases are on the page. Always enough to reach the linked one. */
export function useShownReleases(ids: readonly string[]) {
  const [count, setCount] = useState(FIRST_RELEASES);
  const key = ids.join(",");

  useEffect(() => {
    const showLinked = () => {
      const place = linkedPlace(key.split(","));
      if (place < 0) {
        return;
      }
      setCount((current) => Math.max(current, place + 1));
      requestAnimationFrame(() => {
        document
          .getElementById(window.location.hash.slice(1))
          ?.scrollIntoView();
      });
    };
    showLinked();
    window.addEventListener("hashchange", showLinked);
    return () => window.removeEventListener("hashchange", showLinked);
  }, [key]);

  return {
    left: Math.max(0, ids.length - count),
    shown: count,
    showMore: () => setCount((current) => current + FIRST_RELEASES),
  };
}
