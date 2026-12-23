import { Text } from "@ctrl-ui/react/ui/typography";
import { PersonMark } from "@/components/brand/person-mark";
import {
  CIRCLE_RESULT,
  CIRCLE_STATIONS,
} from "@/features/homepage/components/full-circle/circle-stations";
import { DialRing } from "@/features/homepage/components/full-circle/dial-ring";

interface CircleDialProps {
  /** 0 to 3 for a station, 4 once the request is back where it started. */
  position: number;
}

/**
 * The ring starts and ends with the person who asked, top left. The request
 * travels clockwise and she turns green when the answer reaches her.
 */
export function CircleDial({ position }: CircleDialProps) {
  const isBack = position >= CIRCLE_STATIONS.length;
  const shown = CIRCLE_STATIONS[position] ?? CIRCLE_RESULT;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-160">
      <div className="bg-card shadow-raised absolute inset-[1.5%] rounded-full" />
      <div className="bg-background absolute inset-[7.5%] rounded-full" />
      <DialRing isBack={isBack} position={position} />
      <span className="bg-card absolute top-[14.6%] left-[14.6%] flex -translate-1/2 items-center justify-center rounded-full p-1.5">
        <PersonMark
          className="size-9 sm:size-11"
          facing={135}
          tone={isBack ? "told" : "asker"}
        />
      </span>
      <div className="absolute inset-[15%] flex flex-col items-center justify-center text-center">
        <div
          className="fade-in-0 animate-in text-title flex flex-col items-center gap-3 duration-(--duration-slow) motion-reduce:animate-none"
          key={shown.figure + shown.figureNote}
        >
          <Text
            as="p"
            className="whitespace-nowrap [--text-display--letter-spacing:-0.045em] [--text-display:clamp(3.5rem,1.2rem+9.5vw,7rem)]"
            numeric
            size="display"
          >
            {shown.figure}
          </Text>
          <Text as="p" size="heading-4" tone="muted" weight="normal">
            {shown.figureNote}
          </Text>
        </div>
      </div>
    </div>
  );
}
