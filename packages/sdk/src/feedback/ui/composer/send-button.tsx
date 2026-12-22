import type { ReactNode } from "react";

/** Says what it is doing while it works, and cannot be pressed twice. */
export function SendButton({
  children,
  isBusy,
  isDisabled = false,
}: {
  children: ReactNode;
  isBusy: boolean;
  isDisabled?: boolean;
}) {
  return (
    <button
      aria-busy={isBusy}
      className="button wide submit"
      disabled={isBusy || isDisabled}
      type="submit"
    >
      {isBusy && <span className="spinner" />}
      {children}
    </button>
  );
}
