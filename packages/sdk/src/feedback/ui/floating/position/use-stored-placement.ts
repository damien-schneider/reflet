import { useEffect, useState } from "react";
import type { Point } from "../../../types";

function readStoredPosition(persistKey: string | undefined): Point | null {
  if (!persistKey || typeof localStorage === "undefined") {
    return null;
  }
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(persistKey) ?? "null"
    );
    if (
      typeof stored === "object" &&
      stored !== null &&
      "x" in stored &&
      "y" in stored &&
      typeof stored.x === "number" &&
      typeof stored.y === "number"
    ) {
      return { x: stored.x, y: stored.y };
    }
    return null;
  } catch {
    return null;
  }
}

/** Where the user put it. Without a key it lasts as long as the component. */
export function useStoredPlacement(persistKey: string | undefined) {
  const [placement, setPlacement] = useState<Point | null>(() =>
    readStoredPosition(persistKey)
  );

  useEffect(() => {
    if (!persistKey) {
      return;
    }
    try {
      if (placement) {
        localStorage.setItem(persistKey, JSON.stringify(placement));
      } else {
        localStorage.removeItem(persistKey);
      }
    } catch {
      // Storage can be full or blocked; the position just won't survive a reload.
    }
  }, [persistKey, placement]);

  return { placement, setPlacement };
}
