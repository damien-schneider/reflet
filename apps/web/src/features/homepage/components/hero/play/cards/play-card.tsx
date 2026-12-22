import { cn } from "@ctrl-ui/react/lib/cn";
import type { ComponentProps } from "react";

/** A card that speaks for the asker: its small corner points at her. */
export function PlayCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "border-line bg-card shadow-floating fade-in-0 zoom-in-95 animate-in ease-emphasized pointer-events-auto w-full origin-bottom-left rounded-xl border px-4.5 py-4 duration-(--duration-slow) motion-reduce:animate-none sm:w-85 sm:rounded-bl-[0.25rem]",
        className
      )}
      {...props}
    />
  );
}
