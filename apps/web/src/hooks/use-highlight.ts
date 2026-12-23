"use client";

import { useState } from "react";

/**
 * For a Command whose results come from the server: the first one is
 * highlighted until people move, also after new results. Spread it on Command.
 */
export function useHighlight(values: readonly string[]) {
  const [moved, setMoved] = useState("");
  return {
    onValueChange: setMoved,
    value: values.includes(moved) ? moved : (values[0] ?? ""),
  };
}
