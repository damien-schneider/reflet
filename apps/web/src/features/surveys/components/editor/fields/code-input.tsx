"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import type { ComponentProps } from "react";

/** For what a machine compares letter by letter: an event name, an address. */
export function CodeInput(
  props: Omit<ComponentProps<typeof Input>, "className">
) {
  return (
    <Input
      autoComplete="off"
      className="[--cui-field-font-family:var(--font-mono)]"
      spellCheck={false}
      {...props}
    />
  );
}
