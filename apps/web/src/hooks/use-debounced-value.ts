import { useEffect, useState } from "react";

/** The value, once it has been left alone for a moment. */
export const useDebouncedValue = <Value>(
  value: Value,
  delayMs: number
): Value => {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs, value]);

  return settled;
};
