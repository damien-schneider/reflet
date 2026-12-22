import { STILL_CROWD } from "@/features/homepage/components/hero/crowd/paint/still-crowd";

/** Stands in for the canvas, with the asker of the page in the middle. */
export function StillCrowd() {
  const { height, src, width } = STILL_CROWD;
  return (
    <span className="absolute inset-x-0 bottom-0 h-[calc(var(--asker-bottom)+7rem)] overflow-hidden sm:h-full">
      <svg
        aria-hidden="true"
        className="absolute bottom-(--asker-bottom) left-(--asker-left) h-230 w-400 -translate-x-1/2 translate-y-55"
        viewBox={`0 0 ${width} ${height}`}
      >
        <image height={height} href={src} width={width} />
      </svg>
    </span>
  );
}
