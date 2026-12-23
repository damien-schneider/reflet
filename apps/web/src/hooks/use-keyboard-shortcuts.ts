import { useAtomValue } from "jotai";
import { useEffect, useEffectEvent } from "react";
import { isTyping } from "@/lib/typing-target";
import { singleKeysAtom } from "@/store/page-shortcuts";

type ShortcutMap = Record<string, (event: KeyboardEvent) => void>;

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

/** A letter or a sign alone. People can turn these off on the "?" sheet. */
const isSingleKey = (shortcut: string): boolean => shortcut.length === 1;

/**
 * Keys that work on the whole page: "j", "escape", "meta+enter". The only place
 * that listens for them, besides the G keys of the dashboard.
 */
export function useKeyboardShortcuts(
  shortcuts: ShortcutMap,
  { enabled = true }: UseKeyboardShortcutsOptions = {}
): void {
  const hasSingleKeys = useAtomValue(singleKeysAtom);
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const found = Object.entries(shortcuts).find(([shortcut]) =>
      matches(event, shortcut)
    );
    if (!found) {
      return;
    }
    const [shortcut, run] = found;
    if (!shortcut.includes("+") && isTyping(event)) {
      return;
    }
    if (isSingleKey(shortcut) && !hasSingleKeys) {
      return;
    }
    event.preventDefault();
    run(event);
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
