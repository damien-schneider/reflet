"use client";

import { useState } from "react";

/** The last answer stays on screen while the next one is on its way. */
export const useKept = <Value>(value: Value | undefined): Value | undefined => {
  const [kept, setKept] = useState(value);
  if (value !== undefined && value !== kept) {
    setKept(value);
  }
  return value ?? kept;
};
