import { useEffect, useEffectEvent } from "react";
import { isTyping } from "@/lib/typing-target";

type ShortcutMap = Record<string, () => void>;

interface UseKeyboardShortcutsOptions {
  enabled?: boolean;
}

const MODIFIERS = ["alt", "meta", "shift"] as const;

type Modifier = (typeof MODIFIERS)[number];

/** Meta is Cmd on a Mac and Ctrl everywhere else. */
const isHeld = (event: KeyboardEvent, modifier: Modifier): boolean => {
  if (modifier === "meta") {
    return event.metaKey || event.ctrlKey;
  }
  return modifier === "alt" ? event.altKey : event.shiftKey;
};

const SYMBOL = /^[^a-z0-9]$/;

/** "/" needs Shift on many keyboards: there it says nothing about intent. */
const isRightModifier = (
  event: KeyboardEvent,
  modifier: Modifier,
  parts: readonly string[]
): boolean =>
  isHeld(event, modifier) === parts.includes(modifier) ||
  (modifier === "shift" && SYMBOL.test(event.key));

const matches = (event: KeyboardEvent, shortcut: string): boolean => {
  const parts = shortcut.toLowerCase().split("+");
  const key = parts.pop();
  return (
    event.key.toLowerCase() === key &&
    MODIFIERS.every((modifier) => isRightModifier(event, modifier, parts))
  );
};

/** Keys that work on the whole page: "j", "meta+enter". */
export function useKeyboardShortcuts(
  shortcuts: ShortcutMap,
  { enabled = true }: UseKeyboardShortcutsOptions = {}
): void {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const found = Object.entries(shortcuts).find(([shortcut]) =>
      matches(event, shortcut)
    );
    if (!found) {
      return;
    }
    const [shortcut, run] = found;
    if (!shortcut.includes("+") && isTyping()) {
      return;
    }
    event.preventDefault();
    run();
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const listen = (event: KeyboardEvent) => handleKeyDown(event);
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [enabled]);
}
