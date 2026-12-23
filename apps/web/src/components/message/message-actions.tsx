import type { ReactNode } from "react";

/** Icon buttons in the corner of a message. They appear on hover, focus and touch. */
export function MessageActions({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card shadow-raised absolute -top-1.5 right-0 flex gap-0.5 rounded-md opacity-0 transition-opacity duration-(--duration-fast) group-hover/message:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:bg-transparent pointer-coarse:opacity-100 pointer-coarse:shadow-none">
      {children}
    </div>
  );
}
