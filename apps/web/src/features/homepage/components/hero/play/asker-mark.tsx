import { cn } from "@ctrl-ui/react/lib/cn";
import { PersonMark } from "@/components/brand/person-mark";
import type { Moment } from "@/features/homepage/components/hero/crowd/crowd-choreography";

/**
 * Whoever asks, facing you. The ring is the status of the request: thin while
 * it is open, thick and green once it shipped.
 */
export function AskerMark({ moment }: { moment: Moment }) {
  const hasShipped = moment === "ship" || moment === "survey";
  return (
    <span
      className="pointer-events-none absolute bottom-[calc(var(--asker-bottom)-1.9375rem)] left-[calc(var(--asker-left)-1.9375rem)] grid size-15.5 place-items-center"
      data-crowd="asker"
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 overflow-visible"
        viewBox="0 0 62 62"
      >
        <circle
          className={cn(
            "ease-standard fill-none transition-[stroke,stroke-width,opacity] duration-700 motion-reduce:transition-none",
            hasShipped
              ? "stroke-olive stroke-[3.5]"
              : "stroke-title stroke-[1.3] opacity-75"
          )}
          cx="31"
          cy="31"
          r="31"
        />
      </svg>
      <PersonMark
        className="ease-emphasized zoom-in-125 animate-in size-7.5 duration-500 motion-reduce:animate-none"
        facing={180}
        key={moment}
        tone="asker"
      />
    </span>
  );
}
