import { cn } from "@ctrl-ui/react/lib/cn";
import { RING_PATH } from "@/components/brand/reflet-paths";

/** The Reflet tile. It keeps its two colours on every surface, like a sticker. */
export function RefletMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-6 shrink-0", className)}
      viewBox="0 0 512 512"
    >
      <rect className="fill-graphite" height="512" rx="128" width="512" />
      <path className="fill-cream" d={RING_PATH} fillRule="evenodd" />
    </svg>
  );
}
