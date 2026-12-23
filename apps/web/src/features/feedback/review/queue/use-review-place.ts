"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { reviewHref } from "@/features/feedback/workspace/request-links";

type AskedId = string | null;

interface ReviewPlace {
  /** The request in the address, as Next last told. */
  askedId: AskedId;
  /** Put in the address from here, and not told back yet. */
  sentIds: readonly AskedId[];
  wantedId: AskedId;
}

/** Next tells the address a moment late: an echo of our own steps is no move. */
export const placeAt = (askedId: AskedId, place: ReviewPlace): ReviewPlace =>
  askedId !== place.wantedId && place.sentIds.includes(askedId)
    ? { ...place, askedId }
    : { askedId, sentIds: [], wantedId: askedId };

/** Which request to show. The address follows, for a reload or a link. */
export function useReviewPlace(slug: string) {
  const askedId = useSearchParams().get("id");
  const [place, setPlace] = useState<ReviewPlace>({
    askedId,
    sentIds: [],
    wantedId: askedId,
  });
  if (askedId !== place.askedId) {
    setPlace(placeAt(askedId, place));
  }

  return {
    goTo: (requestId: string | undefined) => {
      const wantedId = requestId ?? null;
      setPlace((current) => ({
        ...current,
        sentIds: [...current.sentIds, wantedId],
        wantedId,
      }));
      /** Next follows the history without asking the server for the page. */
      window.history.replaceState(null, "", reviewHref(slug, requestId));
    },
    /** Keeps the one on screen, also when it is in no address. */
    hold: (requestId: string) =>
      setPlace((current) => ({ ...current, wantedId: requestId })),
    wantedId: place.wantedId,
  };
}
