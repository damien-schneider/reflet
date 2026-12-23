"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { m, useReducedMotion } from "motion/react";

/** Opens where the card would land. The carried card says what that does. */
export function DropSlot() {
  const isStill = useReducedMotion();
  return (
    <m.li
      animate={{ opacity: 1, scale: 1 }}
      aria-hidden="true"
      className="border-faint bg-hover flex h-27 list-none items-center justify-center rounded-xl border border-dashed"
      data-drop-slot=""
      initial={isStill ? false : { opacity: 0, scale: 0.98 }}
      transition={{ duration: isStill ? 0 : 0.16 }}
    >
      <Text as="span" size="label" tone="muted" weight="medium">
        Drop here
      </Text>
    </m.li>
  );
}
