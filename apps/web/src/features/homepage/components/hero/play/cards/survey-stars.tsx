"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { useId, useState } from "react";
import { countOf } from "@/lib/count-words";

const STARS = [1, 2, 3, 4, 5] as const;
const STAR_PATH =
  "M10 1.9l2.5 5.07 5.6.81-4.05 3.95.96 5.57L10 14.67 4.99 17.3l.96-5.57L1.9 7.78l5.6-.81z";
const STAR_SIZE = 20;

/** `share` is how much of the star is filled, so 4.6 looks like 4.6. */
function Star({ share }: { share: number }) {
  const clipId = useId();
  return (
    <svg
      aria-hidden="true"
      className="size-4.5"
      viewBox={`0 0 ${STAR_SIZE} ${STAR_SIZE}`}
    >
      <path className="fill-free" d={STAR_PATH} />
      <clipPath id={clipId}>
        <rect height={STAR_SIZE} width={STAR_SIZE * share} />
      </clipPath>
      <path className="fill-slow" clipPath={`url(#${clipId})`} d={STAR_PATH} />
    </svg>
  );
}

interface SurveyStarsProps {
  average: number;
  onRate: (rating: number) => void;
  rating: number | null;
}

export function SurveyStars({ average, onRate, rating }: SurveyStarsProps) {
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? average;
  return (
    <fieldset className="-ml-1 flex">
      <legend className="sr-only">Add your rating</legend>
      {STARS.map((star) => (
        <Button
          aria-label={countOf(star, "star")}
          aria-pressed={rating === star}
          className="pointer-coarse:h-11 pointer-coarse:w-8.5"
          iconOnly
          key={star}
          onBlur={() => setPreview(null)}
          onClick={() => {
            setPreview(null);
            onRate(star);
          }}
          onFocus={() => setPreview(star)}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") {
              setPreview(star);
            }
          }}
          onPointerLeave={() => setPreview(null)}
          size="xs"
          variant="quiet"
        >
          <Star share={Math.min(1, Math.max(0, shown - star + 1))} />
        </Button>
      ))}
    </fieldset>
  );
}
