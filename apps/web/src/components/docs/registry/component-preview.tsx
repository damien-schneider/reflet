import type { ReactNode } from "react";

/** A component at work, on the ground it will sit on in an app. */
export function ComponentPreview({ children }: { children: ReactNode }) {
  return (
    <div
      className="bg-well flex min-h-60 items-center justify-center overflow-x-auto rounded-2xl p-6 sm:p-10"
      data-copy="skip"
    >
      {children}
    </div>
  );
}
